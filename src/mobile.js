export function visibleViewport() {
  const vv = window.visualViewport;
  const width = Math.round((vv && vv.width) || window.innerWidth || document.documentElement.clientWidth || 1);
  const height = Math.round((vv && vv.height) || window.innerHeight || document.documentElement.clientHeight || 1);
  return {
    width: Math.max(1, width),
    height: Math.max(1, height),
    left: vv ? vv.offsetLeft || 0 : 0,
    top: vv ? vv.offsetTop || 0 : 0,
  };
}

export function isPortraitViewport() {
  const view = visibleViewport();
  return view.height > view.width;
}

export function isMobileDevice() {
  const ua = navigator.userAgent || "";
  const iPadOS = navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1;
  const mobileUA = /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua) || iPadOS;
  const coarse = window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(any-pointer: coarse)").matches;
  const noHover = window.matchMedia("(hover: none)").matches;
  const touch = (navigator.maxTouchPoints || 0) > 0;
  const shortScreen = Math.min(screen.width || window.innerWidth, screen.height || window.innerHeight);
  const phoneLike = shortScreen <= 1024 && Math.min(window.innerWidth, window.innerHeight) <= 920;
  return phoneLike && (mobileUA || ((coarse || noHover) && touch));
}

export function isMobilePortrait() {
  return isMobileDevice() && isPortraitViewport();
}

export function isMobileLandscape() {
  return isMobileDevice() && !isPortraitViewport();
}

export function syncMobileClasses() {
  const root = document.documentElement;
  const mobile = isMobileDevice();
  const portrait = isPortraitViewport();
  root.classList.toggle("is-mobile", mobile);
  root.classList.toggle("mobile-port", mobile && portrait);
  root.classList.toggle("mobile-land", mobile && !portrait);
  root.classList.toggle("needs-rotate", mobile && portrait);
  return { mobile, portrait };
}

export async function tryLockLandscape() {
  const orientation = screen.orientation;
  if (!orientation || typeof orientation.lock !== "function") return false;
  try {
    await orientation.lock("landscape");
    return true;
  } catch {
    try {
      await orientation.lock("landscape-primary");
      return true;
    } catch {
      return false;
    }
  }
}

export function armInlineVideo(video) {
  if (!video) return;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.setAttribute("disablepictureinpicture", "");
  video.controls = false;
  video.removeAttribute("controls");
}
