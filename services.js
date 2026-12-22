/* This is the only file to edit when you want to change what is on the TV.
   After any change, raise TV_VERSION by 1.
   Do not put passwords or private links here. The page is public. */
var TV_VERSION = 3;

var TV_ROWS = [
  {
    title: "Live sport",
    kind: "football",
    /* "live" tiles play inside this page. Use the HLS (.m3u8) link of a channel that
       the broadcaster itself streams free to everyone. */
    tiles: [
      { name: "Real Madrid TV", note: "English", id: "rmtv", live: "https://rmtv.akamaized.net/hls/live/2043154/rmtv-en-web/master.m3u8" },
      { name: "Bahrain Sports 1", note: "Arabic", id: "bahrain1", live: "https://5c7b683162943.streamlock.net/live/ngrp:sportsone_all/playlist.m3u8" },
      { name: "Bahrain Sports 2", note: "Arabic", id: "bahrain2", live: "https://5c7b683162943.streamlock.net/live/ngrp:bahrainsportstwo_all/playlist.m3u8" },
      { name: "Oman Sports", note: "Arabic", id: "oman", live: "https://partneta.cdn.mgmlcdn.com/omsport/smil:omsport.stream.smil/chunklist.m3u8" },
      { name: "MNB Sport", note: "Mongolian", id: "mnb", live: "https://live.mnb.mn/hls/mnb_sport.stream.m3u8" }
    ]
  },
  {
    title: "Live news",
    kind: "news",
    tiles: [
      { name: "Al Jazeera", note: "English", id: "aje", live: "https://live-hls-apps-aje-fa.getaj.net/AJE/index.m3u8" },
      { name: "DW News", note: "English", id: "dw", live: "https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8" },
      { name: "TRT World", note: "English", id: "trtworld", live: "https://tv-trtworld.medya.trt.com.tr/master.m3u8" },
      { name: "SABC News", note: "South Africa", id: "sabc", live: "https://sabconetanw.cdn.mangomolo.com/news/smil:news.stream.smil/chunklist_b250000_t64MjQwcA==.m3u8" },
      { name: "News Central", note: "Nigeria", id: "newscentral", live: "https://wf.newscentral.ng:8443/hls/stream.m3u8" }
    ]
  },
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
    title: "Movie websites (may not open on this TV)",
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
    title: "Football websites (may not open on this TV)",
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
