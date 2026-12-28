// Fictional sample data. No links to real accounts.
function sample() {
  const roots = ['studio.alba','leon.trails','ninaframes','atlas.print','maya.shoots','jo.ceramics','felix.notes','isa.rivers','finn.alpine','urbanform','saturn.cafe','archie.paper'];
  const first = 'arlo nora sol jade elio mira ren olive lune noel lila aria axel jude romy leo mica hugo ezra thea'.split(' ');
  const second = 'makes notes studio films field light archive walks atlas paper drafts north coast form sun wild'.split(' ');
  const names = Array.from({length:1210}, (_,i) => roots[i] || first[i%20]+'.'+second[Math.floor(i/20)%16]+'_'+i);
  const mutual = names.filter((_,i) => i%5===0 || i%5===2 || i%5===4).slice(0,642);
  const outgoing = names.filter((_,i) => i%5===1).slice(0,177);
  const followers = new Set(names.filter(n => !outgoing.includes(n)));
  const following = new Set(names.filter(n => outgoing.includes(n) || mutual.includes(n)));
  const before = {
    followers: new Set([...followers].slice(24).concat(names.filter(n=>outgoing.includes(n)).slice(0,9))),
    following: new Set([...following].slice(12).concat(names.filter(n=>!following.has(n)).slice(0,7)))
  };
  return {now:{followers,following},before, saved:new Set([names[2],names[7],names[11]])};
}
