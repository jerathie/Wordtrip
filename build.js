// Builds public/index.html from the files in app/. Run: node build.js
// node build.js preview  -> also writes preview.html with the font inside (for a preview without the website)
const fs = require("fs");
const read = (f) => fs.readFileSync(f, "utf8");
const content = ["city-guides", "berlin-class", "berlin-life", "journey", "scotland", "australia", "world", "q1", "analysis", "q2", "q3", "q4"].map((f) => read(`app/content/${f}.js`)).join("\n");
const html = read("app/template.html").split("/*CSS*/").join(read("app/style.css")).split("/*APP*/").join(["app/sets.js"].map(read).join("\n") + content + "\n" + read("app/app.js").split("/*PLACES*/").join(read("app/places.js")).split("/*MOTION*/").join(read("app/motion.js")).split("/*PLAN*/").join(read("app/plan.js")).split("/*STUDIO*/").join(read("app/studio.js")+read("app/courses.js")+read("app/install.js")));
fs.writeFileSync("public/index.html", html);
if (process.argv[2] === "preview") fs.writeFileSync("preview.html", html.replace("</script>\n</body>", () => read("app/preview-mock.js") + "</script>\n<script>" + read("public/qr.js") + "</script>\n</body>").split("/icons/icon-192.png").join("data:image/png;base64," + fs.readFileSync("public/icons/icon-192.png").toString("base64")).replace("/fonts/cabin.woff2", "data:font/woff2;base64," + fs.readFileSync("public/fonts/cabin.woff2").toString("base64")).replace(/<link rel="(manifest|icon|apple-touch-icon|preload)"[^>]*>\n?/g, ""));
console.log("built");
