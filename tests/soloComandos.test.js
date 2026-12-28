const path = require("path");
const { getAllJsFiles } = require("../src/core/cargarModulos");

test("src/commands solo contiene slash commands o módulos de botones: ninguno se ignora al arrancar (#635)", () => {
    const sinData = getAllJsFiles(path.join(__dirname, "../src/commands"))
        .filter((f) => !require(f).data)
        .filter((f) => !require(f).componentHandlers?.length);
    expect(sinData.map((f) => path.basename(f))).toEqual([]);
});
