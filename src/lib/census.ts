export const source =
  "https://census2020.statsghana.gov.gh/gssmain/fileUpload/reportthemelist/2021%20PHC%20General%20Report%20Vol%203C_Background%20Characteristics_181121.pdf#page=51";
export const total = 30832019;
// GSS PHC 2021 volume 3C, table 5.1.
export const housingSource =
  "https://census2021.statsghana.gov.gh/gssmain/fileUpload/reportthemesub/Volume%203K_Housing%20Characteristics_240222.pdf#page=58";
export const localitySource = source.replace("#page=51", "#page=54");
// Urban counts from volume 3C table 5.2, households from volume 3K table 5.1.
const data: [string, number, number, number, number][] = [
  ["Western", 2060585, 1045227, 1062865, 621349],
  ["Central", 2859821, 1390987, 1654703, 838493],
  ["Greater Accra", 5455692, 2679063, 5001141, 1702160],
  ["Volta", 1659040, 790685, 698329, 491373],
  ["Eastern", 2925653, 1436951, 1505820, 881328],
  ["Ashanti", 5440463, 2679914, 3353850, 1523101],
  ["Western North", 880921, 451948, 262428, 240086],
  ["Ahafo", 564668, 285340, 274914, 152801],
  ["Bono", 1208649, 596676, 708481, 317994],
  ["Bono East", 1203400, 603136, 633255, 288725],
  ["Oti", 747248, 377392, 243869, 174031],
  ["Northern", 2310939, 1141705, 1095808, 437934],
  ["Savannah", 653266, 327687, 193579, 133114],
  ["North East", 658946, 322149, 214946, 108088],
  ["Upper East", 1301226, 631263, 330258, 264404],
  ["Upper West", 901502, 440317, 238284, 190193],
];
export const regions = data
  .map(([name, count, male, urban, households]) => ({
    urban,
    households,
    rural: count - urban,
    name,
    count,
    male,
    female: count - male,
  }))
  .sort((a, b) => b.count - a.count);
export const fmt = (n: number) => n.toLocaleString("en-US");
export const pct = (n: number, d = total) => ((100 * n) / d).toFixed(1) + "%";
export const topics = [
  {
    title: "Population",
    label: "Total population",
    value: "30.83M",
    note: "People enumerated in Ghana",
    url: source,
  },
  {
    title: "Education",
    label: "Literacy rate",
    value: "69.8%",
    note: "People aged 6 and older who were literate",
    url: "https://census2021.statsghana.gov.gh/gssmain/fileUpload/reportthemesub/2021%20PHC%20General%20Report%20Vol%203D_Literacy%20and%20Education.pdf#page=43",
  },
  {
    title: "Water & sanitation",
    label: "Basic drinking water",
    value: "87.7%",
    note: "Households with basic drinking water services",
    url: "https://census2021.statsghana.gov.gh/subreport.php?Volume-3M-Water-and-Sanitation=&readreport=NjMzMzk0MDg5LjAzNg%3D%3D",
  },
];
