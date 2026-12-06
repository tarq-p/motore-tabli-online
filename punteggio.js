// Punteggio «Quanto conviene contattarlo», da 0 a 100, per il motore Lavazza Tablì.
// Regole dichiarate, senza dati storici di vendita: e' una stima per decidere da chi partire.
// NON e' tarato su clienti veri: i valori per tipo di attivita' sono scelte nostre da verificare con chi vende.
// Ogni indicatore vale da 0 a 100, oppure null se non lo sappiamo: quelli che non sappiamo
// non abbassano il punteggio, i pesi si ridistribuiscono sugli altri.
(function(){
  // tipi in ordine di priorita'; bisogno = quanto quel posto offre di solito un caffe' a ospiti e clienti
  // e ha persone che lo bevono ogni giorno (stima nostra); uso = come si propone la macchina
  const TIPI = {
    immobiliare: {label:'Agenzie immobiliari', rango:1, bisogno:85, uso:'caffè agli ospiti durante visite e firme'},
    viaggi:      {label:'Agenzie viaggi', rango:2, bisogno:80, uso:'caffè ai clienti mentre scelgono il viaggio'},
    caf:         {label:'CAF, patronati e consulenza fiscale', rango:3, bisogno:80, uso:'caffè a chi aspetta in sala'},
    studi:       {label:'Studi tecnici e professionisti', rango:4, bisogno:75, uso:'caffè a clienti e collaboratori'},
    benessere:   {label:'Centri benessere e spa', rango:5, bisogno:75, uso:'caffè agli ospiti, in accoglienza e relax'},
    parrucchieri:{label:'Parrucchieri e centri estetici', rango:6, bisogno:70, uso:'caffè alle clienti durante il trattamento'},
    aziende:     {label:'Aziende e uffici', rango:7, bisogno:70, uso:'caffè per il team e per chi viene in visita'}
  };
  const NOMI = {A:'Quante persone passano (clienti, ospiti, dipendenti)', B:'Quanto offre il caffè nel suo settore', E:'Come contattarlo'};
  const PESI = {A:.35, B:.45, E:.20};

  function scala(n, soglie){ for(const [s,v] of soglie) if(n>=s) return v; return soglie[soglie.length-1][1]; }

  // quello che arriva dal sito letto resta salvato nel browser: se un dato vecchio o rovinato non ha la forma giusta, lo sistemo
  function pulisci(li){
    if(!li || typeof li!=='object') return null;
    const o={...li};
    o.concorrenti = Array.isArray(li.concorrenti) ? li.concorrenti.filter(x=>typeof x==='string').slice(0,10) : [];
    for(const k of ['dipendenti','sedi']){ const n=+li[k]; o[k] = Number.isFinite(n)&&n>0 ? Math.min(n,5000) : null; }
    for(const k of ['accoglienza','appuntamenti','caffe','sala','showroom','team','lavoro','online']){ const n=+li[k]; o[k] = Number.isFinite(n)&&n>0 ? n : 0; }
    return o;
  }

  function calcola(l, ctx){
    l = {...l, li:pulisci(l.li)}; ctx = ctx || {};
    const li = (l.li && l.li.vivo) ? l.li : null;
    const ind = {}, perche = [], manca = [], crit = [];
    const t = TIPI[l.type] || {bisogno:50};

    // A · quante persone passano: solo da quello che dice il suo sito (dipendenti, ospiti, appuntamenti, sedi)
    let A = null;
    if(li){
      const v = [];
      if(li.dipendenti) v.push(scala(li.dipendenti, [[50,100],[20,85],[8,65],[0,40]]));
      if(li.appuntamenti>0) v.push(75);
      if(li.accoglienza>0 || li.sala>0) v.push(80);
      if(li.showroom>0) v.push(70);
      if(li.team>0) v.push(55);
      if(v.length) A = Math.max(...v);
      if(li.dipendenti) perche.push('Sul sito parla di circa '+li.dipendenti+' persone: più bocche, più caffè.');
      if(li.accoglienza>0 || li.sala>0) perche.push('Parla di accoglienza o sala d\'attesa: ospiti a cui offrire un caffè.');
      if(li.appuntamenti>0) perche.push('Lavora su appuntamento: i clienti restano un po\' in sede.');
      if(li.showroom>0) perche.push('Ha uno showroom o uno spazio aperto al pubblico.');
    }
    if(A==null) manca.push('Quante persone passano (clienti, ospiti, dipendenti): non lo dice nessun dato aperto.');
    ind.A = A;

    // B · quanto offre caffe': la base del suo tipo, piu' quello che dice il sito
    let B = t.bisogno;
    if(li){
      if(li.caffe>0){ B += 5; perche.push('Sul sito parla di caffè: è un tema che sente.'); }
      if(li.accoglienza>0 || li.sala>0) B += 8;
      if(li.online>0 && !li.accoglienza && !li.appuntamenti && !li.sala && ['caf','studi','aziende'].includes(l.type)){ B -= 10; crit.push('Sul sito sembra lavorare soprattutto da remoto: meno ospiti in sede.'); }
    }
    ind.B = Math.max(0, Math.min(100, B));
    if(!li) manca.push('Se ha ospiti in sede e se serve già il caffè: il sito non è stato letto, e lo dice comunque solo una chiacchierata.');

    // E · come contattarlo
    ind.E = l.canale===0?100 : l.canale===1?70 : l.canale===2?45 : 0;
    if(l.canale===2) crit.push('Solo telefono: niente WhatsApp né email.');

    let s = 0, w = 0;
    for(const k of Object.keys(PESI)) if(ind[k]!=null){ s += ind[k]*PESI[k]; w += PESI[k]; }
    let lead = w ? Math.round(s/w) : 0;

    const catena = (l.sedi||1)>=2 || (li && li.sedi>=2);
    if(catena){ lead = Math.min(100, lead+5); perche.push('Ha più sedi: una trattativa, più macchine.'); }
    if(li && li.lavoro>0) perche.push('Cerca personale: sta crescendo.');

    const conf = Math.round(100*w);
    const classe = lead>=70?'hi' : lead>=55?'mid' : lead>=40?'val' : 'low';
    return {lead, classe, ind, pesi:PESI, nomi:NOMI, perche, manca, crit, gia:false, catena, conf, stagione:false, reparti:t.uso||''};
  }

  window.MD_PUNTEGGIO = {TIPI, NOMI, PESI, calcola};
})();
