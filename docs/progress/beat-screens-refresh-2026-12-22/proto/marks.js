// 刻む印(1色)。字の色で塗る
const { uri } = require('./common');
const svg = (p) => uri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>${p}</svg>`);
module.exports = {
  play: svg("<path d='M6 3.5v17l14-8.500z'/>"),
  again: svg("<path d='M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l6-4.500L12 1z'/>"),
  back: svg("<path d='M11 4L3 12l8 8v-5h10V9H11z'/>"),
  dice: svg("<path d='M3 6h4.500l3 4-1.800 2.400L6 9H3zM21 7.500L16.500 3v3H14L6 15H3v3h4.500l8-9h1v3zM21 16.500L16.500 12v3h-1l-2-2.300-1.900 2.300L14 18h2.500v3z'/>"),
  crown: svg("<path d='M2 7l5 4 5-7 5 7 5-4-2 11H4zM4 20h16v2H4z'/>"),
  note: svg("<path d='M9 4l11-2v13.500a3.500 3.500 0 1 1-2.500-3.300V7L11.500 8.200v9.300A3.500 3.500 0 1 1 9 14.200z'/>"),
  gear: svg("<path d='M3 5h9v3H3zM16 5h5v3h-5zM12.500 3h3v7h-3zM3 16h4v3H3zM11 16h10v3H11zM7.500 14h3v7h-3z'/>"),
  turn: svg("<path d='M2 8.500L8 3v3.500h13v4H8V14zM22 15.500L16 21v-3.500H3v-4h13V10z'/>"),
};
