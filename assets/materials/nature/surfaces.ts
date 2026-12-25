export const temperateGroundScans = {
  cliff: 'shared:material/rock-face',
  meadow: {
    color: new URL('./aerial_grass_rock_diff.jpg', import.meta.url).href,
    normal: new URL('./aerial_grass_rock_nor_gl.jpg', import.meta.url).href,
  },
  earth: {
    color: new URL('./forest_ground_04_diff.jpg', import.meta.url).href,
    normal: new URL('./forest_ground_04_nor_gl.jpg', import.meta.url).href,
  },
};
