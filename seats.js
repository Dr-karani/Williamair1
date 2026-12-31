// Typical 2-2 layouts. Confirm row numbers against William Air's real aircraft and edit here.
export const LAYOUTS={'ATR 72':{seats:70},'Fokker 50':{seats:50}};
export const seatList=type=>Array.from({length:LAYOUTS[type]?.seats||0},(_,i)=>(Math.floor(i/4)+1)+'ACDF'[i%4]);
