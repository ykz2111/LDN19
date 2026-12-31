// The five authored weather states: sky, cloud, sun, fog and precipitation.
// Kept free of Three and the render pipeline so the load screen's spawn set-up
// and node checks can read the same table the weather system drives.
export const forecasts = [
  { label: 'Clear', icon: 'cloud-sun', cloudCover:.42, towers:.65, precipitation:0 },
  { label: 'Overcast', icon: 'cloudy', fog:.0029, horizon:0xb3c2ca, sky:0x8293a5, sun:.26, cloudCover:.85, towers:.28, precipitation:.36 },
  { label: 'Rain', icon: 'cloud-rain', fog:.0026, horizon:0x8b9eae, sky:0x4d6278, sun:.16, wet:true, cloudCover:.95, towers:.83, precipitation:1 },
  { label: 'Fog', icon: 'cloud-fog', fog:.016, horizon:0xc6cece, sky:0xc0caca, sun:.1, cloudCover:.93, towers:.08, precipitation:.24 },
  { label: 'Snow', icon: 'snowflake', fog:.0075, horizon:0xd7dfe6, sky:0x9aabba, sun:.22, snow:true, cloudCover:.88, towers:.35, precipitation:.41 }
];
