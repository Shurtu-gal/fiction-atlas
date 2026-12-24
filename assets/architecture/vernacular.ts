// Drawing conventions for anonymous buildings. Keep the palette and
// proportions independent of the series, checkpoint and named landmarks.
export const districts={
  pasture:{stone:'#d9bb82',light:'#ffe3a1',timber:'#694627',roofs:['#716333','#98603c','#b18945','#726337'],rise:.84,flat:0},
  highland:{stone:'#aa9e87',light:'#ddc49d',timber:'#533321',roofs:['#584033','#806547','#966842','#574338'],rise:.93,flat:0},
  slate:{stone:'#909794',light:'#c5c4af',timber:'#493b32',roofs:['#4a5e64','#424952','#774132','#576367'],rise:1.12,flat:0},
  woodland:{stone:'#9c774f',light:'#d2a470',timber:'#472d1c',roofs:['#534939','#754833','#536437','#936445'],rise:.9,flat:0},
  quay:{stone:'#d0bea0',light:'#f7e3bf',timber:'#613d2b',roofs:['#975035','#425d68','#b7603e','#9e3924'],rise:1.21,flat:.14},
  limestone:{stone:'#d5c6a6',light:'#f4ebd5',timber:'#705136',roofs:['#47757a','#63777d','#8a5142','#4d6875'],rise:1.18,flat:.32},
  sandstone:{stone:'#d69a64',light:'#ffe2ab',timber:'#874b31',roofs:['#b97544','#985439','#cb8b50','#537376'],rise:1.07,flat:.84},
  brick:{stone:'#b07751',light:'#deb175',timber:'#6a3d28',roofs:['#985135','#b36940','#bc7959','#9e5138'],rise:1.15,flat:.92},
  tile:{stone:'#c8aa7b',light:'#ebcb98',timber:'#61432f',roofs:['#954029','#993e28','#734031','#ad5a38'],rise:1,flat:.06},
} as const;
export type District=keyof typeof districts;
