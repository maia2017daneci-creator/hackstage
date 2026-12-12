const sc = [
  {n:'Cautious', brands:50, sub:39, camps:20, avg:1000, fee:0.04},
  {n:'Base', brands:150, sub:39, camps:80, avg:1000, fee:0.04},
  {n:'Strong', brands:400, sub:39, camps:250, avg:1000, fee:0.04},
];
for (const s of sc) {
  const subM = s.brands * s.sub;
  const feeM = s.camps * s.avg * s.fee;
  const m = subM + feeM;
  console.log(s.n, 'sub/mo', subM, 'fee/mo', feeM, 'total/mo', m, 'total/yr', m*12, 'fee share %', Math.round(feeM/m*100));
}
