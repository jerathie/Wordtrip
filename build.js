// Builds public/index.html from the files in app/. Run: node build.js
const fs = require("fs");
const t = fs.readFileSync("app/template.html", "utf8");
const data = fs.readFileSync("app/data.js", "utf8") + "\n" + fs.readFileSync("app/data2.js", "utf8") + "\n" + fs.readFileSync("app/data3.js", "utf8");
const app = fs.readFileSync("app/app.js", "utf8");
fs.writeFileSync("public/index.html", t.split("/*DATA*/").join(data).split("/*APP*/").join(app));
console.log("public/index.html built");
