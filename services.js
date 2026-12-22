/* This is the only file to edit when you want to change what is on the TV.
   After any change, raise TV_VERSION by 1.
   Do not put passwords or private links here. The page is public. */
var TV_VERSION = 2;

var TV_ROWS = [
  {
    title: "Free films, play here",
    kind: "films",
    /* "film" tiles play inside this page. Use a direct MP4 link that is free to share. */
    tiles: [
      { name: "His Girl Friday", note: "Comedy, 1940", id: "his-girl-friday", film: "https://archive.org/download/his_girl_friday/his_girl_friday.mp4" },
      { name: "House on Haunted Hill", note: "Horror, 1959", id: "haunted-hill", film: "https://archive.org/download/The_House_On_Haunted_Hill/The_House_On_Haunted_Hill.mp4" },
      { name: "Night of the Living Dead", note: "Horror, 1968", id: "living-dead", film: "https://archive.org/download/Night.Of.The.Living.Dead_1080p/NightOfTheLivingDead_720p.mp4" },
      { name: "Cyrano de Bergerac", note: "Drama, 1950", id: "cyrano", film: "https://archive.org/download/Cyrano_DeBergerac/Cyrano_De_Bergerac.mp4" },
      { name: "White Zombie", note: "Horror, 1932", id: "white-zombie", film: "https://archive.org/download/WhiteZombie/White_Zombie.mp4" }
    ]
  },
  {
    title: "Movie sites",
    kind: "movies",
    tiles: [
      { name: "YouTube", note: "Free", url: "https://www.youtube.com/" },
      { name: "Internet Archive", note: "Free classic films", url: "https://archive.org/details/feature_films" },
      { name: "Plex", note: "Free with ads", url: "https://www.plex.tv/watch-free/" },
      { name: "Shahid", note: "Free and paid", url: "https://shahid.mbc.net/" },
      { name: "Netflix", note: "Paid", url: "https://www.netflix.com/" }
    ]
  },
  {
    title: "Football",
    kind: "football",
    tiles: [
      { name: "SportyTV", note: "Free on YouTube", url: "https://www.youtube.com/@sportytvafrica" },
      { name: "FIFA+ on DAZN", note: "Some free matches", url: "https://www.dazn.com/en-KE/home" },
      { name: "DStv Stream", note: "Paid", url: "https://www.dstv.com/en-ke/" },
      { name: "Match times", note: "BBC fixtures", url: "https://www.bbc.com/sport/football/scores-fixtures" },
      { name: "TV check", note: "What this TV can play", url: "test.html" }
    ]
  }
];
