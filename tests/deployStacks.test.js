// El tope de memoria del bot es 1 GB con 1 MB de swap (#881). Con memswap_limit igual a mem_limit y 1g, en
// producción el cgroup tenía memory.swap.max=max y en uno nuevo daba 0; probablemente systemd lo reescribía
// desde MemorySwapMax=infinity. Con 1025m el cgroup y systemd guardan 1048576.
const fs = require("fs");
const path = require("path");

const raiz = path.join(__dirname, "..");
const ficheros = ["deploy/portainer-stack.yml", "deploy/docker-compose.local.yml"];

const bytes = (valor) => {
    const m = /^(\d+)([kmg]?)$/.exec(valor);
    const factores = { "": 1, k: 1024, m: 1024 ** 2, g: 1024 ** 3 };
    return Number(m[1]) * factores[m[2]];
};
const leer = (fichero) => {
    const texto = fs.readFileSync(path.join(raiz, fichero), "utf8");
    const valor = (clave) => new RegExp(`^\\s*${clave}:\\s*(\\S+)`, "m").exec(texto)?.[1];
    return { memLimit: valor("mem_limit"), memSwapLimit: valor("memswap_limit") };
};

test.each(ficheros)("%s limita la memoria a 1 GB y deja solo 1 MB de swap", (fichero) => {
    const { memLimit, memSwapLimit } = leer(fichero);
    expect(bytes(memLimit)).toBe(1024 ** 3);
    expect(bytes(memSwapLimit)).toBe(1025 * 1024 ** 2);
    expect(bytes(memSwapLimit)).toBeGreaterThan(bytes(memLimit));
});
