/* This is the only file to edit when you want to change what is on the TV.
   After any change, raise TV_VERSION by 1.
   Do not put passwords or private links here. The page is public. */
var TV_VERSION = 1;

var TV_ROWS = [
  {
    title: "Movies and shows",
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
