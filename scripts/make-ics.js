/* Ghi lại assets/thiep-cuoi.ics theo mục event trong js/config.js: node scripts/make-ics.js */
"use strict";
const fs = require("fs");
const path = require("path");
global.window = {};
require("../js/config.js");
const { ics } = require("../js/calendar.js");
fs.writeFileSync(path.join(__dirname, "../assets/thiep-cuoi.ics"), ics(window.WEDDING_CONFIG.event));
