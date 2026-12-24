"use strict";
// Changes applied to upstream files by `npm run setup`.
// Each entry: { file, find, replace, description }. `find` must match exactly once.
// Keep `find` short so as little upstream code as possible is quoted here.
module.exports = [
  {
    file: "main.html",
    find: '<script src="hammer.min.js"></script>',
    replace: '<script src="build-info.js"></script>\n\t<script src="hammer.min.js"></script>',
    description: "Log the build on startup (#6)",
  },
];
