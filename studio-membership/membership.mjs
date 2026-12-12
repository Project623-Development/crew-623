// Demo only. Production authorization must run on a trusted backend.
const limits=Object.freeze({beta:10,founding:10,standard:10,premium:Infinity});
export class MembershipDemo {
  plan='standard';
  members=[];
  get limit(){return limits[this.plan]}
  changePlan(plan){if(!Object.hasOwn(limits,plan))throw Error('Invalid plan');if(this.members.length>limits[plan])throw Error('Remove excess seats before changing plans.');this.plan=plan}
  invite(name,email){name=name.trim();email=email.trim().toLowerCase();if(!name||!/^\S+@\S+\.\S+$/.test(email))throw Error('Enter a name and valid demo email.');if(this.members.some(m=>m.email===email))throw Error('Teacher already invited.');if(this.members.length>=this.limit)throw Error('Membership limit reached.');this.members.push({name,email,status:'pending'})}
  accept(email){const m=this.members.find(m=>m.email===email.trim().toLowerCase());if(!m||m.status!=='pending')throw Error('No pending invitation.');m.status='active'}
  remove(email){this.members=this.members.filter(m=>m.email!==email.trim().toLowerCase())}
}
