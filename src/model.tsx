import {choices,metric} from "./types";
import type {Inputs,Model} from "./types";
type Commit={id:string;parents:string[];message:string};
type Graph={nodes:Commit[];branch:Record<string,string>;head:string;detached:boolean};
const standard:Graph={nodes:[{id:"c0",parents:[],message:"Initial"},{id:"c1",parents:["c0"],message:"Foundation"},{id:"c2",parents:["c1"],message:"Feature"},{id:"c3",parents:["c1"],message:"Main update"}],branch:{main:"c3",feat:"c2"},head:"main",detached:false};
const exercises=["Clean linear rebase","Rescue detached HEAD","Hotfix cherry-pick","Fast-forward merge","Merge divergent branches","Revert a change","Move branch pointer","Compare two branches"];
const instructions=["Switch to feat and rebase it onto main.","Checkout c2, commit, then create a branch at HEAD.","Switch to main and cherry-pick c2.","Switch to c1, create a new branch, and merge main.","While on main, merge feat.","Run git revert HEAD and inspect the new commit.","Reset main to HEAD~1 and inspect the remaining branch pointers.","Switch between main and feat and inspect the common parent."];
const read=(s:string)=>JSON.parse(s) as Graph;
function step(graph:Graph,raw:string){
 const g=structuredClone(graph),nodes=g.nodes;
 const current=()=>g.detached?g.head:g.branch[g.head];
 const resolve=(ref:string)=>{const [name,a]=ref.split("~"),steps=a?Number(a):0;let id=name==="HEAD"?current():Object.hasOwn(g.branch,name)?g.branch[name]:name;
  if(!Number.isInteger(steps)||steps<0||steps>200)throw Error("Invalid revision offset.");for(let i=0;i<steps;i++)id=nodes.find(n=>n.id===id)?.parents[0]??"";
  if(!nodes.some(n=>n.id===id))throw Error("Unknown revision "+ref);return id;
 };
 const move=(id:string)=>{if(g.detached)g.head=id;else g.branch[g.head]=id;};
 const append=(message:string,parents:string[])=>{if(nodes.length>=75)throw Error("This simulation allows up to 75 commits.");const id="c"+nodes.length;nodes.push({id,parents,message});move(id);return id;};
 const ancestry=(id:string)=>{const all=new Set<string>(),todo=[id];while(todo.length){const p=todo.pop()!;if(all.has(p))continue;all.add(p);todo.push(...(nodes.find(n=>n.id===p)?.parents??[]));}return all;};
 const branch=(name:string,start=current())=>{if(!/^[a-z][a-z0-9/_-]{0,25}$/i.test(name)||Object.hasOwn(g.branch,name)||["constructor","prototype","__proto__"].includes(name))throw Error("Enter an unused branch name.");g.branch[name]=start;};
 const parts=raw.trim().replace(/^git\s+/,"").split(/\s+/);const [verb,a,b]=parts;
 switch(verb){
  case "commit":append(raw.match(/-m\s+["']?([^"']+)["']?$/)?.[1]??"New commit",[current()]);break;
  case "branch":branch(a,b?resolve(b):current());break;
  case "checkout":
  case "switch":
   if(["-b","-c"].includes(a)){branch(b,parts[3]?resolve(parts[3]):current());g.head=b;g.detached=false;}
   else if(Object.hasOwn(g.branch,a)){g.head=a;g.detached=false;}
   else{g.head=resolve(a);g.detached=true;}
   break;
  case "merge":{const target=resolve(a),id=current();if(ancestry(id).has(target))break;if(ancestry(target).has(id))move(target);else append("Merge "+a,[id,target]);break;}
  case "cherry-pick":{const target=resolve(a);append("Pick "+target+": "+nodes.find(n=>n.id===target)!.message,[current()]);break;}
  case "reset":if(a!=="--hard")throw Error("This simulation expects git reset --hard REV.");move(resolve(b));break;
  case "revert":append("Revert "+resolve(a),[current()]);break;
  case "rebase":{
   const target=resolve(a),seen=ancestry(target),redo:Commit[]=[];let id=current();
   while(id&&!seen.has(id)){const old=nodes.find(n=>n.id===id)!;if(old.parents.length>1)throw Error("This exercise rebases linear commits.");redo.push(old);id=old.parents[0];}
   move(target);for(const old of redo.reverse())append("Rebase "+old.id+": "+old.message,[current()]);
   break;
  }
  default:throw Error("Supported commands: commit, branch, checkout, switch, merge, rebase, cherry-pick, reset, revert.");
 }
 return g;
}
function execute(v:Inputs,command:string){const next=step(read(v.graph),command),undo=[...JSON.parse(v.undo),v.graph].slice(-16);return {...v,graph:JSON.stringify(next),undo:JSON.stringify(undo),command:""};}
export const model:Model={initial:{graph:JSON.stringify(standard),undo:"[]",command:"git commit",exercise:exercises[0]},autoSave:true,
 fields:[{key:"command",label:"Git command"},{key:"exercise",label:"Guided scenario",kind:"select",options:choices(exercises)}],
 actions:[{label:"Execute",apply:v=>execute(v,v.command)},...["git commit","git switch main","git switch feat","git merge feat","git rebase main","git cherry-pick c2"].map(command=>({label:command,apply:(v:Inputs)=>execute(v,command)})),
 {label:"Undo",apply:v=>{const old=JSON.parse(v.undo),previous=old.pop();return previous?{...v,graph:previous,undo:JSON.stringify(old)}:v;}},{label:"Reset graph",apply:v=>({...v,graph:JSON.stringify(standard),undo:"[]"})}],
 run(v){
  const g=read(v.graph),end=g.detached?g.head:g.branch[g.head],branchNames=Object.keys(g.branch);
  const levels=new Map<string,number>();for(const c of g.nodes)levels.set(c.id,c.parents.length?Math.max(...c.parents.map(p=>levels.get(p)??0))+1:0);
  const x=(id:string)=>42+74*g.nodes.findIndex(n=>n.id===id),y=(id:string)=>35+((levels.get(id)??0)%3)*49;
  return {metrics:[metric("HEAD",end+" · "+(g.detached?"detached":g.head)),metric("Commits in graph",g.nodes.length),metric("Branches",branchNames.length)],
   view:<><p>{instructions[exercises.indexOf(v.exercise)]}</p><div className="bench-scroll"><svg width={Math.max(320,g.nodes.length*74+45)} height="183" role="img" aria-label="Git commit parent graph">
    {g.nodes.flatMap(c=>c.parents.map(p=><path key={c.id+p} d={"M"+x(c.id)+" "+y(c.id)+"L"+x(p)+" "+y(p)} stroke="var(--border)" strokeWidth="2"/>))}
    {g.nodes.map(c=><g key={c.id}><circle cx={x(c.id)} cy={y(c.id)} r="16" fill={end===c.id?"var(--accent)":"var(--bg-elevated)"} stroke="var(--border)"/><text x={x(c.id)} y={y(c.id)+4} textAnchor="middle" fill={end===c.id?"var(--accent-fg)":"var(--text-primary)"} fontSize="11">{c.id}</text><text x={x(c.id)} y={y(c.id)+35} textAnchor="middle" fill="var(--text-muted)" fontSize="10">{branchNames.filter(b=>g.branch[b]===c.id).join(", ")}</text></g>)}</svg></div></>,
   table:{headers:["Commit","Parents","Label"],rows:g.nodes.map(c=>[c.id,c.parents.join(", "),c.message])},text:"HEAD "+end+"\n"+branchNames.map(n=>n+" → "+g.branch[n]).join("\n"),caption:"The exercises model commit ancestry and branch pointers. They do not touch a real repository or simulate file conflicts."};
 }
};
