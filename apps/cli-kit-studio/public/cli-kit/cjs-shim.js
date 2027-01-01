/* First-party CommonJS shim so the unchanged upstream spinners.js can run as a classic script. */
(function (root) {
  var json = null;
  try {
    var xhr = new XMLHttpRequest();
    var script = document.currentScript;
    var jsonUrl = script && script.src
      ? new URL("spinners.json", script.src).href
      : "spinners.json";
    xhr.open("GET", jsonUrl, false);
    xhr.send(null);
    if (xhr.status >= 200 && xhr.status < 300) {
      json = JSON.parse(xhr.responseText);
    }
  } catch (err) {
    json = null;
    root.__CLI_KIT_LOAD_ERROR__ = String(err && err.message ? err.message : err);
  }

  root.require = function (id) {
    if (id === "./spinners.json" || id === "spinners.json") {
      if (!json) {
        throw new Error("CLI kit spinners.json failed to load");
      }
      return json;
    }
    throw new Error("Cannot require " + id);
  };
  root.module = { exports: {} };
  root.process = {
    stdout: {
      isTTY: false,
      write: function () {},
    },
    stderr: {
      isTTY: false,
      write: function () {},
    },
  };
})(window);
