// Catálogo de materiales y cantidades por sucursal
const catalogoMateriales = [
    {
        nombre: "Cartulina A4",
        descripcion: "Cartulina tamaño A4 de varios colores.",
        cantidades: [350, 180, 220, 150]
    },
    {
        nombre: "Cartulina A3",
        descripcion: "Cartulina blanca tamaño A3.",
        cantidades: [120, 60, 80, 45]
    },
    {
        nombre: "Papel Bond A3",
        descripcion: "Papel blanco tamaño A3.",
        cantidades: [500, 250, 300, 200]
    },
    {
        nombre: "Mica A4",
        descripcion: "Lámina transparente para emplasticar documentos A4.",
        cantidades: [300, 150, 180, 120]
    },
    {
        nombre: "Mica A3",
        descripcion: "Lámina transparente para emplasticar documentos A3.",
        cantidades: [100, 50, 70, 40]
    },
    {
        nombre: "Pastas para anillar",
        descripcion: "Pastas para encuadernación de varios colores.",
        cantidades: [250, 120, 150, 90]
    },
    {
        nombre: "Pastas transparentes para anillar",
        descripcion: "Cubiertas transparentes de varios colores para encuadernación.",
        cantidades: [250, 140, 160, 100]
    },
    {
        nombre: "Papel Sticker",
        descripcion: "Papel adhesivo para impresión.",
        cantidades: [150, 80, 100, 60]
    },
    {
        nombre: "Cartulina Hilo A4",
        descripcion: "Cartulina texturizada tamaño A4.",
        cantidades: [180, 90, 120, 70]
    },
    {
        nombre: "Goma en barra pequeña",
        descripcion: "Adhesivo sólido de tamaño pequeño.",
        cantidades: [60, 30, 40, 25]
    },
    {
        nombre: "Goma en barra mediana",
        descripcion: "Adhesivo sólido de tamaño mediano.",
        cantidades: [45, 25, 30, 20]
    },
    {
        nombre: "Folder de pasta transparente",
        descripcion: "Folder con cubierta transparente de varios colores.",
        cantidades: [100, 50, 65, 40]
    },
    {
        nombre: "Carpeta de cartón",
        descripcion: "Carpeta de cartón de varios colores.",
        cantidades: [120, 60, 80, 45]
    },
    {
        nombre: "Sobre manila A4",
        descripcion: "Sobre amarillo para documentos A4.",
        cantidades: [200, 100, 130, 80]
    },
    {
        nombre: "Portahojas transparente",
        descripcion: "Funda transparente para proteger documentos.",
        cantidades: [300, 150, 200, 100]
    },
    {
        nombre: "Cartón prensado A4",
        descripcion: "Cartón rígido de color café tamaño A4.",
        cantidades: [100, 50, 65, 35]
    },
    {
        nombre: "Papel fotográfico A4",
        descripcion: "Papel para impresión de fotografías tamaño A4.",
        cantidades: [200, 100, 120, 70]
    },
    {
        nombre: "Papel fotográfico A3",
        descripcion: "Papel para impresión de fotografías tamaño A3.",
        cantidades: [80, 40, 50, 30]
    },
    {
        nombre: "Esferos",
        descripcion: "Bolígrafos para escritura.",
        cantidades: [150, 80, 100, 60]
    },
    {
        nombre: "Marcadores",
        descripcion: "Marcadores para escritura y trabajos escolares.",
        cantidades: [60, 35, 45, 25]
    },
    {
        nombre: "Lápices Mongol",
        descripcion: "Lápices de grafito marca Mongol.",
        cantidades: [120, 70, 90, 50]
    },
    {
        nombre: "CD regrabable",
        descripcion: "Disco regrabable sin contenido.",
        cantidades: [40, 20, 25, 15]
    },
    {
        nombre: "DVD en blanco",
        descripcion: "Disco DVD sin contenido para grabación.",
        cantidades: [50, 25, 30, 20]
    },
    {
        nombre: "Resma de papel A4",
        descripcion: "Resma de papel blanco tamaño A4.",
        cantidades: [50, 25, 35, 20]
    }
];

const idsSucursales = [1, 2, 3, 4];

// Generar los materiales con sus cantidades por sucursal
export const materialesIniciales = idsSucursales.flatMap(
    (idSucursal, indiceSucursal) => {

        return catalogoMateriales.map((material, indiceMaterial) => ({

            id: indiceSucursal * catalogoMateriales.length
                + indiceMaterial + 1,

            idSucursal,

            nombre: material.nombre,

            descripcion: material.descripcion,

            cantidad: material.cantidades[indiceSucursal]

        }));
    }
);