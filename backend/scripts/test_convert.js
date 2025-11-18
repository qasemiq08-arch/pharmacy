function normalizeFa(t){
  return (t||'').replace(/\u064A/g,'ی').replace(/\u0643/g,'ک').replace(/\s{2,}/g,' ').trim();
}
const FORM_MAP=[
  {re:/\binjection\b/gi,fa:'آمپول'},
  {re:/\bsolution\b/gi,fa:'محلول'},
  {re:/\bsyrup\b/gi,fa:'شربت'},
  {re:/\btablet\b/gi,fa:'قرص'},
  {re:/\bcapsule\b/gi,fa:'کپسول'},
  {re:/\bointment\b/gi,fa:'پماد'},
  {re:/\bcream\b/gi,fa:'کرم'},
  {re:/\bdrops\b/gi,fa:'قطره'},
  {re:/\bspray\b/gi,fa:'اسپری'},
  {re:/\bsuspension\b/gi,fa:'سوسپانسیون'},
];
const ROUTE_MAP=[
  {re:/\bnasal\b/gi,fa:'بینی'},
  {re:/\bophthalmic\b/gi,fa:'چشمی'},
  {re:/\boral\b/gi,fa:'خوراکی'},
  {re:/\btopical\b/gi,fa:'موضعی'},
  {re:/\bintravenous\b/gi,fa:'وریدی'},
  {re:/\bintramuscular\b/gi,fa:'عضلانی'},
  {re:/\bsubcutaneous\b/gi,fa:'زیرجلدی'},
  {re:/\bparenteral\b/gi,fa:'تزریقی'},
];
const CHEMICAL_MAP=[
  {re:/\bacetate\b/gi,fa:'استات'},
  {re:/\bsulfate\b/gi,fa:'سولفات'},
  {re:/\bhydrochloride\b/gi,fa:'هیدروکلراید'},
  {re:/\bnitrate\b/gi,fa:'نیترات'},
  {re:/\bphosphate\b/gi,fa:'فسفات'},
  {re:/\bsodium\b/gi,fa:'سدیم'},
  {re:/\bpotassium\b/gi,fa:'پتاسیم'},
];
const NAME_MAP={
  'ABIRATERONE':'آبیراترون',
};
function joinNumberUnit(str){
  return (str||'').replace(/(\d+)\s*(mcg|mg|g|mci|iu|ml|mL|l|L)\b/gi,(m,num,unit)=>`${num}${unit}`);
}
function extractAndTranslateParts(en){
  if(!en) return '';
  let s=en.trim();
  s=s.replace(/\(\s*AS\s+/gi,'(به‌صورت ');
  const doseMatches=[];
  s=s.replace(/(\d+)\s*(mcg|mg|g|mci|iu|ml|mL|l|L)\b/gi,(m)=>{doseMatches.push(m);return ' ';}).replace(/\s{2,}/g,' ').trim();
  const dose=joinNumberUnit(doseMatches.join(' ')).trim();
  let routeFa='';
  for(const {re,fa} of ROUTE_MAP){ if(re.test(s)){ routeFa=fa; s=s.replace(re,' ').replace(/\s{2,}/g,' ').trim(); break; } }
  let formFa='';
  for(const {re,fa} of FORM_MAP){ if(re.test(s)){ formFa=fa; s=s.replace(re,' ').replace(/\s{2,}/g,' ').trim(); break; } }
  let chemicalFa='';
  for(const {re,fa} of CHEMICAL_MAP){ if(re.test(s)){ chemicalFa=fa; s=s.replace(re,' ').replace(/\s{2,}/g,' ').trim(); break; } }
  const nameEn=s.trim().replace(/\s{2,}/g,' ');
  const nameFa=NAME_MAP[nameEn.toUpperCase()]||nameEn;
  const parts=[nameFa,chemicalFa,formFa,routeFa,dose].filter(Boolean);
  return normalizeFa(parts.join(' '));
}

const input='ABIRATERONE ACETATE TABLET ORAL 250 mg';
console.log(extractAndTranslateParts(input));
