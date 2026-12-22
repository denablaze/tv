/* This is the only file to edit when you want to change what is on the TV.
   After any change, raise TV_VERSION by 1.
   Do not put passwords or private links here. The page is public.

   live: the HLS (.m3u8) link of a channel that the broadcaster streams free to everyone.
   film: a direct MP4 link that is free to share.
   url:  a website. It leaves this page, and many do not open in the TV's old browser. */
var TV_VERSION = 4;

var TV_LISTS = [
  {
    title: "Sport",
    items: [
      { name: "Real Madrid TV", note: "English", live: "https://rmtv.akamaized.net/hls/live/2043154/rmtv-en-web/master.m3u8" },
      { name: "DD Sports", note: "India", live: "https://d3qs3d2rkhfqrt.cloudfront.net/out/v1/b17adfe543354fdd8d189b110617cddd/index.m3u8" },
      { name: "TVR Sport", note: "Romania", live: "https://tvr-sport.lg.mncdn.com/tvrsport/smil:tvrsport.smil/playlist.m3u8" },
      { name: "Bahrain Sports 1", note: "Arabic", live: "https://5c7b683162943.streamlock.net/live/ngrp:sportsone_all/playlist.m3u8" },
      { name: "Bahrain Sports 2", note: "Arabic", live: "https://5c7b683162943.streamlock.net/live/ngrp:bahrainsportstwo_all/playlist.m3u8" },
      { name: "Oman Sports", note: "Arabic", live: "https://partneta.cdn.mgmlcdn.com/omsport/smil:omsport.stream.smil/chunklist.m3u8" },
      { name: "Al Iraqia Sport", note: "Arabic", live: "https://imn-live.esite-lab.com/hls/iraqia-sports-1.m3u8" },
      { name: "Sport Total FM", note: "Romania", live: "https://livesptfm.com/SPTFM/Live/playlist.m3u8" },
      { name: "MNB Sport", note: "Mongolia", live: "https://live.mnb.mn/hls/mnb_sport.stream.m3u8" }
    ]
  },
  {
    title: "News",
    items: [
      { name: "Al Jazeera", note: "English", live: "https://live-hls-apps-aje-fa.getaj.net/AJE/index.m3u8" },
      { name: "Africanews", note: "English", live: "https://cdn-euronews.akamaized.net/live/eds/africanews-en/25049/index.m3u8" },
      { name: "Euronews", note: "English", live: "https://cdn-euronews.akamaized.net/live/eds/euronews-en/25002/index.m3u8" },
      { name: "DW News", note: "English", live: "https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8" },
      { name: "TRT World", note: "English", live: "https://tv-trtworld.medya.trt.com.tr/master.m3u8" },
      { name: "SABC News", note: "South Africa", live: "https://sabconetanw.cdn.mangomolo.com/news/smil:news.stream.smil/chunklist_b250000_t64MjQwcA==.m3u8" },
      { name: "News Central", note: "Nigeria", live: "https://wf.newscentral.ng:8443/hls/stream.m3u8" },
      { name: "India Today", note: "English", live: "https://indiatodaylive.akamaized.net/hls/live/2014320/indiatoday/indiatodaylive/playlist.m3u8" },
      { name: "Scripps News", note: "USA", live: "https://content.uplynk.com/channel/4bb4901b934c4e029fd4c1abfc766c37.m3u8" },
      { name: "Sky News Arabia", note: "Arabic", live: "https://stream.skynewsarabia.com/hls/sna.m3u8" },
      { name: "Al Jazeera Mubasher", note: "Arabic", live: "https://live-hls-web-ajm.getaj.net/AJM/index.m3u8" }
    ]
  },
  {
    title: "Africa and general",
    items: [
      { name: "Kameme TV", note: "Kenya", live: "https://kamemetv.co.ke/hls/ktv.m3u8" },
      { name: "Akili Kids", note: "Kenya", live: "https://m6.livecdn.io/akilikids.co.ke/akilikids.smil/playlist.m3u8" },
      { name: "Spark TV", note: "Uganda", live: "https://ams-2629.antmedia.cloud/LiveApp/streams/spark2026_adaptive.m3u8" },
      { name: "RTV", note: "Rwanda", live: "https://5c46fa289c89f.streamlock.net/rtv25/rtv/playlist.m3u8" },
      { name: "TV10", note: "Rwanda", live: "https://5c46fa289c89f.streamlock.net/pub1live/mystream/playlist.m3u8" },
      { name: "TRT 1", note: "Turkey", live: "https://tv-trt1.medya.trt.com.tr/master.m3u8" },
      { name: "TRT Music", note: "Turkey", live: "https://tv-trtmuzik.medya.trt.com.tr/master.m3u8" },
      { name: "Bahrain TV", note: "Arabic", live: "https://5c7b683162943.streamlock.net/live/ngrp:bahraintvmain_all/playlist.m3u8" }
    ]
  },
  {
    title: "Films",
    items: [
      { name: "His Girl Friday", note: "Comedy, 1940", film: "https://archive.org/download/his_girl_friday/his_girl_friday.mp4" },
      { name: "House on Haunted Hill", note: "Horror, 1959", film: "https://archive.org/download/The_House_On_Haunted_Hill/The_House_On_Haunted_Hill.mp4" },
      { name: "Night of the Living Dead", note: "Horror, 1968", film: "https://archive.org/download/Night.Of.The.Living.Dead_1080p/NightOfTheLivingDead_720p.mp4" },
      { name: "Cyrano de Bergerac", note: "Drama, 1950", film: "https://archive.org/download/Cyrano_DeBergerac/Cyrano_De_Bergerac.mp4" },
      { name: "White Zombie", note: "Horror, 1932", film: "https://archive.org/download/WhiteZombie/White_Zombie.mp4" }
    ]
  },
  {
    title: "Websites",
    note: "These open in the browser. Many do not work on this TV.",
    items: [
      { name: "YouTube", note: "Free", url: "https://www.youtube.com/" },
      { name: "Internet Archive", note: "Free classic films", url: "https://archive.org/details/feature_films" },
      { name: "Plex", note: "Free with ads", url: "https://www.plex.tv/watch-free/" },
      { name: "Shahid", note: "Free and paid", url: "https://shahid.mbc.net/" },
      { name: "Netflix", note: "Paid", url: "https://www.netflix.com/" },
      { name: "SportyTV", note: "On YouTube", url: "https://www.youtube.com/@sportytvafrica" },
      { name: "FIFA+ on DAZN", note: "Some free matches", url: "https://www.dazn.com/en-KE/home" },
      { name: "DStv Stream", note: "Paid", url: "https://www.dstv.com/en-ke/" },
      { name: "Match times", note: "BBC fixtures", url: "https://www.bbc.com/sport/football/scores-fixtures" }
    ]
  }
];
