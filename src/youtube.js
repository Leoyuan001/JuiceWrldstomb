export function createOfficialPlayer() {
  let player = null;
  let ready = false;
  let wantPlay = false;
  const status = document.querySelector("#mv-status");

  function startIfReady() {
    if (!ready || !player || !wantPlay) return;
    player.unMute();
    player.setVolume(80);
    player.playVideo();
  }

  window.onYouTubeIframeAPIReady = () => {
    player = new window.YT.Player("yt-player", {
      events: {
        onReady: () => {
          ready = true;
          const iframe = player.getIframe();
          iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
          startIfReady();
        },
        onError: () => {
          if (status) status.hidden = false;
        },
        onStateChange: (event) => {
          if (event.data === window.YT.PlayerState.PLAYING && status) {
            status.hidden = true;
          }
          if (event.data === window.YT.PlayerState.ENDED && wantPlay) {
            player.seekTo(0);
            player.playVideo();
          }
        },
      },
    });
  };

  if (!document.querySelector("script[src='https://www.youtube.com/iframe_api']")) {
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  }

  return {
    play() {
      wantPlay = true;
      startIfReady();
    },
  };
}
