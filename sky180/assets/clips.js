// Films 3D (Blender).
// floor : clic sur un étage, les étages du dessus s'envolent (effet Okavi 360) ; floor_rev : le retour.
// doorin : on franchit le seuil (vraie scène 3D) et l'image s'arrête exactement sur la vue de départ de la marche.
// film : le film drone FPV (1080p sur ordinateur, 720p sur téléphone, 480p si la connexion est lente ; le lecteur
// descend tout seul d'une qualité si la vidéo s'arrête pour charger).
// door : la porte de l'appartement qui s'ouvre (coupé avant l'intérieur, qui est montré par la vraie scène).
window.SKY_CLIPS = {
  floor: { src: 'assets/clips/floor.mp4', rev: 'assets/clips/floor_rev.mp4', rate: 1 },
  door: { src: 'assets/clips/door.mp4', plate: 'assets/door_plate.json' },
  doorin: { src: 'assets/clips/doorin.mp4' },
  doorin104: { src: 'assets/clips/doorin104.mp4?v=1218b' },
  film: { src: 'assets/film/fpv.mp4?v=1211', small: 'assets/film/fpv_720.mp4?v=1211', low: 'assets/film/fpv_480.mp4?v=1211', tiny: 'assets/film/fpv_360.mp4?v=1211', poster: 'assets/film/fpv_poster.jpg' },
  film104: { src: 'assets/film/fpv104.mp4?v=1222f', small: 'assets/film/fpv104_720.mp4?v=1222f', low: 'assets/film/fpv104_480.mp4?v=1222f', tiny: 'assets/film/fpv104_360.mp4?v=1222f', poster: 'assets/film/fpv104_poster.jpg?v=1222f' },
};
