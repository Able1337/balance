/* Weekly weight confirmation. Pure calendar-date arithmetic, no storage or DOM. */
(function(root){
'use strict';
const DAY=86400000;
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const stamp=s=>Date.parse(s+'T12:00:00Z');
const add=(d,n)=>new Date(stamp(d)+n*DAY).toISOString().slice(0,10);
const median=values=>{const a=[...values].sort((a,b)=>a-b),mid=Math.floor(a.length/2);return a.length?(a.length%2?a[mid]:(a[mid-1]+a[mid])/2):null};
function summarize(profile,entries,on){
 if(!profile||!validDate(profile.start)||!validDate(on)||on<profile.start)throw Error('Некорректная дата недельной фиксации');
 const minimum=profile.weeklyMinMeasurements??3;if(!Number.isInteger(minimum)||minimum<3||minimum>7)throw Error('Нужно от 3 до 7 взвешиваний за неделю');
 const completeWeeks=Math.floor((stamp(on)-stamp(profile.start))/DAY/7),currentStart=add(profile.start,completeWeeks*7),nextCheck=add(currentStart,7),groups=new Map();
 let latestWeight=profile.weight,latestDate=profile.start;
 const rows=Object.entries(entries||{}).filter(([d,e])=>validDate(d)&&d>=profile.start&&d<=on&&Number.isFinite(e?.weight)&&e.weight>=20&&e.weight<=500).sort(([a],[b])=>a.localeCompare(b));
 for(const [d,e]of rows){const week=Math.floor((stamp(d)-stamp(profile.start))/DAY/7);if(!groups.has(week))groups.set(week,[]);groups.get(week).push(e.weight);latestWeight=e.weight;latestDate=d}
 let confirmedWeight=profile.weight,confirmedAt=null,previousWeight=profile.weight;const history=[];
 // Empty weeks keep the previous result. Iterate observed weeks, even for old plans.
 for(const [week,values]of [...groups].sort(([a],[b])=>a-b)){
  if(week>=completeWeeks||values.length<minimum)continue;
  previousWeight=confirmedWeight;confirmedWeight=median(values);confirmedAt=add(profile.start,(week+1)*7);
  history.push({start:add(profile.start,week*7),end:add(profile.start,week*7+6),checkedAt:confirmedAt,count:values.length,weight:confirmedWeight,previousWeight,change:previousWeight-confirmedWeight});
 }
 const lastWeek=completeWeeks?groups.get(completeWeeks-1)||[]:null;
 const lost=profile.weight-confirmedWeight,total=profile.weight-profile.goal,pc=total>0?Math.max(0,Math.min(100,lost/total*100)):0;
 return {latestWeight,latestDate,confirmedWeight,confirmedAt,lost,pc,remaining:Math.max(0,(confirmedWeight-profile.goal)*7700),minimum,currentStart,nextCheck,currentCount:(groups.get(completeWeeks)||[]).length,lastWeekCount:lastWeek?.length??null,lastWeekInsufficient:lastWeek!==null&&lastWeek.length<minimum,history};
}
const api={summarize,median,validDate,add};if(typeof module!=='undefined')module.exports=api;else root.BalanceWeeklyWeight=api;
})(typeof globalThis!=='undefined'?globalThis:this);
