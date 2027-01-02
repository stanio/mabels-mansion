(() => {
  resetRooms();
  document.getElementById("reveal-all").disabled = false;
  document.getElementById("reveal-all").parentNode.hidden = false;
  document.getElementById("reveal-all").onclick = resetRooms;

  (function ZoomLens() {
    let lensMode;
    function setLensMode(mode) {
      const map = document.getElementById("game-map").classList;
      if (lensMode) map.remove("lens-" + lensMode);
      if (mode) map.add("lens-" + mode);
      lensMode = mode;
    }
    document.getElementById("map-options").hidden = false;
    for (const opt of document.getElementsByName("zoom-lens")) {
      opt.addEventListener("change", evt => setLensMode(evt.target.value));
      if (opt.checked) lensMode = opt.value;
    }
    setLensMode(lensMode);
  })();

  function ScrollPos(behavior) {
    this.top = 0;
    this.left = 0;
    this.behavior = (behavior === undefined) ? "instant" : behavior;
  }
  ScrollPos.prototype.save = function save(target) {
    this.top = window.scrollY;
    this.left = window.scrollX;
    this.target = target;
  };
  ScrollPos.prototype.restore = function restore() {
    if (this.target) {
      this.target.focus(ScrollPos.PREVENT_SCROLL);
    }
    window.scrollTo(this);
  };
  ScrollPos.PREVENT_SCROLL = { preventScroll: true };
  ScrollPos.SMOOTH_CENTER = {
    behavior: "smooth", block: "center", inline: "center"
  };

  let currentScroll = new ScrollPos();
  let backPos = new ScrollPos("smooth");

  forEachRoom(img => img.tabIndex = 0);

  if (location.hash.startsWith("#room-")) {
    focusRoom(location.hash.substring(1), false);
  }

  document.addEventListener("focus", evt => {
    if (evt.target === document) return;

    const target = evt.target;
    if (isRoomTarget(target)) {
      let targetHash = "#" + target.id;
      if (location.hash != targetHash) {
        replaceHash(targetHash);
      }
    }
    return true;
  }, true);

  document.addEventListener("blur", evt => {
    if (evt.target === document) return;

    if (location.hash.startsWith("#room-") &&
        !isRoomTarget(evt.relatedTarget) &&
        document.activeElement != evt.target &&
        !replaceHash.adjusting) {
      replaceHash("");
    }
  }, true);

  function isRoomTarget(target) {
    return target && target.id &&
      target.localName === "img" &&
      target.closest("#game-map")
  }

  function replaceHash(hash) {
    replaceHash.adjusting = true;
    currentScroll.save();
    location.replace(hash || "#");
    currentScroll.restore();
    if (hash === "") {
      history.replaceState(null, null, location.toString().replace(/#$/, ""));
    }
  }

  window.addEventListener("hashchange", evt => {
    replaceHash.adjusting = false;
    focusRoom(location.hash.substring(1));
  });

  document.body.addEventListener("click", evt => {
    let roomId = getRoomRef(evt.target);
    if (roomId) {
      backPos.save(document.activeElement);
      replaceHash("#" + roomId);
      evt.preventDefault();
    }
  }, true);

  function getRoomRef(elem) {
    let hash = elem.getAttribute("href");
    if (elem.localName == "a" && hash.startsWith("#room-")) {
      return hash.substring(1);
    }
  }

  let preview = document.getElementById("room-preview");
  let previewTrigger;
  let shiftKey = false;

  ["mouseover", "focus"].forEach(type => {
    document.body.addEventListener(type, evt => {
      if (showRoomPreview(evt.target) ||
          previewTrigger == document.activeElement) {
        return;
      }
      // REVISIT: Reset previewTrigger?
      preview.style.display = "none";
    }, true); 
  });

  function showRoomPreview(source) {
    let roomId = getRoomRef(source);
    if (roomId) {
      preview.alt = roomId;
      updatePreviewSrc();

      // 256x192 - preview dimensions, 22 - text line height
      let vport = document.documentElement;
      let anchor = source;
      let x = anchor.offsetLeft + Math.min(0,
          vport.clientWidth + vport.scrollLeft - anchor.offsetLeft - 256);
      let y = anchor.offsetTop;
      y += (y - vport.scrollTop + 192 + 22 > vport.clientHeight) ? -192 : 22;

      preview.style.position = "absolute";
      preview.style.top = y + "px";
      preview.style.left = x + "px";

      preview.style.display = "block";
      previewTrigger = anchor;
      return true;
    }
    return false;
  }

  document.addEventListener("scrollend", () => {
    showRoomPreview(document.activeElement);
  });

  ["mousemove", "click"].forEach(type => {
    document.body.addEventListener(type, evt => {
      if (getRoomRef(evt.target)) return;

      if (previewTrigger != document.activeElement) {
        preview.style.display = "none";
      }
    });
  });

  function updatePreviewSrc() {
    if (preview.alt) {
      let reveal = document.getElementById("reveal-all").checked;
      let src = preview.alt + (reveal ^ shiftKey ? "-empty" : "") + ".png";
      if (!preview.src.endsWith(src)) preview.src = src;
    }
  }

  ["keydown", "keyup"].forEach(type => {
    document.body.addEventListener(type, evt => {
      if (evt.keyCode === 16) {
        shiftKey = (evt.type === "keydown");
        updatePreviewSrc();
      }
    });
  });

  document.body.addEventListener("keydown", evt => {
    if (evt.keyCode === 8 && backPos.target) {
      backPos.restore();
      backPos.target = null;
    }
  });

  function focusRoom(id, scrollIntoView) {
    let room = id && document.getElementById(id);
    if (room) {
      currentScroll.save();
      room.focus(ScrollPos.PREVENT_SCROLL);
      currentScroll.restore();
      if (scrollIntoView || scrollIntoView === undefined) {
        room.scrollIntoView(ScrollPos.SMOOTH_CENTER);
      }
    }
  }

  function resetRooms() {
    let empty = document.getElementById("reveal-all").checked;
    forEachRoom(img => img.src = img.alt + (empty ? "-empty" : "") + ".png");
  }

  function forEachRoom(imgFunc) {
    let map = document.getElementById("game-map");
    for (let img of map.getElementsByTagName("img")) {
      imgFunc(img);
    }
  }
})();
