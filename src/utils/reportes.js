import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import {
    esAdministrador,
    puedeGestionarSucursal,
    obtenerMovimientosPermitidos
} from './permisos';

const azulOscuro = "FF071D49";
const azul = "FF1565C0";
const celeste = "FFEAF2FC";
const blanco = "FFFFFFFF";
const verde = "FF008000";
const rojo = "FFDC2626";

const tipoArchivo =
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// Crear el encabezado institucional del reporte
const prepararHoja = (
    hoja,
    titulo,
    sucursal,
    usuario,
    columnas
) => {

    hoja.columns = columnas.map(item => ({
        width: item.ancho
    }));

    const cantidadColumnas = columnas.length;

    hoja.mergeCells(1, 1, 1, cantidadColumnas);
    hoja.mergeCells(2, 1, 2, cantidadColumnas);
    hoja.mergeCells(3, 1, 3, cantidadColumnas);
    hoja.mergeCells(4, 1, 4, cantidadColumnas);
    hoja.mergeCells(5, 1, 5, cantidadColumnas);

    hoja.getCell("A1").value = "BLUE ZONE";
    hoja.getCell("A2").value = titulo;
    hoja.getCell("A3").value = sucursal;
    hoja.getCell("A4").value = `Generado por: ${usuario.usuario}`;
    hoja.getCell("A5").value = `Fecha: ${new Date().toLocaleString()}`;

    for (let fila = 1; fila <= 5; fila++) {

        hoja.getRow(fila).height = fila === 1 ? 35 : 23;

        for (let columna = 1; columna <= cantidadColumnas; columna++) {

            const celda = hoja.getCell(fila, columna);

            celda.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: azulOscuro }
            };

            celda.font = {
                name: "Calibri",
                color: { argb: blanco },
                bold: fila <= 2,
                size: fila === 1 ? 22 : 12
            };

            celda.alignment = {
                horizontal: "center",
                vertical: "middle"
            };
        }
    }

    hoja.getRow(7).values = columnas.map(item => item.titulo);
    hoja.getRow(7).height = 30;

    hoja.getRow(7).eachCell(celda => {

        celda.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: azul }
        };

        celda.font = {
            name: "Calibri",
            bold: true,
            color: { argb: blanco }
        };

        celda.alignment = {
            horizontal: "center",
            vertical: "middle",
            wrapText: true
        };
    });

    // Mantener visibles los encabezados
    hoja.views = [
        {
            state: "frozen",
            ySplit: 7
        }
    ];
};

// Aplicar formato a las filas de información
const agregarFila = (hoja, datos) => {

    const fila = hoja.addRow(datos);

    fila.height = 32;

    fila.eachCell({ includeEmpty: true }, celda => {

        celda.font = {
            name: "Calibri",
            size: 11,
            color: { argb: azulOscuro }
        };

        celda.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: {
                argb: fila.number % 2 === 0 ? celeste : blanco
            }
        };

        celda.alignment = {
            vertical: "middle",
            wrapText: true
        };

        celda.border = {
            bottom: {
                style: "thin",
                color: { argb: "FFCBD5E1" }
            }
        };
    });

    return fila;
};

// Agregar el resumen al final del reporte
const agregarResumen = (hoja, texto, valor) => {

    const fila = hoja.addRow([texto, valor]);

    fila.height = 25;

    fila.eachCell(celda => {

        celda.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: azulOscuro }
        };

        celda.font = {
            bold: true,
            color: { argb: blanco }
        };

        celda.alignment = {
            vertical: "middle"
        };
    });
};

// Descargar en web o compartir en dispositivos móviles
const guardarExcel = async (libro, nombreArchivo) => {

    const buffer = await libro.xlsx.writeBuffer();
    const datos = new Uint8Array(buffer);

    if (Platform.OS === "web") {

        const archivo = new Blob(
            [datos],
            { type: tipoArchivo }
        );

        const url = URL.createObjectURL(archivo);

        const enlace = document.createElement("a");

        enlace.href = url;
        enlace.download = nombreArchivo;

        document.body.appendChild(enlace);

        enlace.click();
        enlace.remove();

        setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 1000);

    } else {

        const archivo = new File(
            Paths.cache,
            nombreArchivo
        );

        await archivo.create({
            overwrite: true
        });

        await archivo.write(datos);

        const disponible = await Sharing.isAvailableAsync();

        if (!disponible) {
            throw new Error("No se puede compartir el archivo");
        }

        await Sharing.shareAsync(archivo.uri, {
            mimeType: tipoArchivo,
            dialogTitle: "Reporte Blue Zone",
            UTI: "org.openxmlformats.spreadsheetml.sheet"
        });
    }
};

// Generar el reporte de inventario
export const exportarInventario = async (
    usuario,
    materiales,
    sucursales,
    idSucursal = null
) => {

    if (!usuario || !usuario.activo) {
        throw new Error("Acceso no autorizado");
    }

    const administrador = esAdministrador(usuario);

    if (idSucursal === null && !administrador) {
        idSucursal = usuario.idSucursal;
    }

    const sucursalesPermitidas = sucursales.filter(item =>

        item.activo === true &&
        puedeGestionarSucursal(usuario, item.id) &&
        (
            idSucursal === null ||
            item.id === idSucursal
        )
    );

    if (
        idSucursal !== null &&
        !sucursalesPermitidas.some(item => item.id === idSucursal)
    ) {
        throw new Error("Acceso no autorizado");
    }

    // Filtrar los materiales autorizados
    const materialesFiltrados = materiales.filter(item =>
        sucursalesPermitidas.some(
            sede => sede.id === item.idSucursal
        )
    );

    const sucursal = sucursalesPermitidas.find(
        item => item.id === idSucursal
    );

    const nombreSucursal = idSucursal === null
        ? "Todas las sucursales"
        : sucursal.nombre;

    
    const ExcelJS = Platform.OS === "web"
        ? require('exceljs/dist/exceljs.min.js')
        : require('exceljs/dist/exceljs.bare.min.js');
    const libro = new ExcelJS.Workbook();

    libro.creator = "Blue Zone";
    libro.created = new Date();

    const hoja = libro.addWorksheet("Inventario");

    const columnas = [
        { titulo: "ID", ancho: 12 },
        { titulo: "Sucursal", ancho: 30 },
        { titulo: "Ubicación", ancho: 28 },
        { titulo: "Material", ancho: 25 },
        { titulo: "Descripción", ancho: 45 },
        { titulo: "Stock disponible", ancho: 22 },
        { titulo: "Estado", ancho: 20 }
    ];

    prepararHoja(
        hoja,
        "REPORTE DE INVENTARIO",
        nombreSucursal,
        usuario,
        columnas
    );

    materialesFiltrados.forEach(item => {

        const sede = sucursalesPermitidas.find(
            sucursal => sucursal.id === item.idSucursal
        );

        const fila = agregarFila(hoja, [
            item.id,
            sede.nombre,
            sede.ubicacion,
            item.nombre,
            item.descripcion,
            item.cantidad,
            item.cantidad > 0 ? "Disponible" : "Sin stock"
        ]);

        fila.getCell(6).alignment = {
            horizontal: "center",
            vertical: "middle"
        };

        fila.getCell(7).font = {
            bold: true,
            color: {
                argb: item.cantidad > 0 ? verde : rojo
            }
        };
    });

    hoja.autoFilter = {
        from: "A7",
        to: {
            row: Math.max(7, hoja.lastRow.number),
            column: columnas.length
        }
    };

    const totalUnidades = materialesFiltrados.reduce(
        (total, item) => total + item.cantidad, 0
    );

    hoja.addRow([]);

    agregarResumen(
        hoja,
        "Materiales registrados",
        materialesFiltrados.length
    );

    agregarResumen(
        hoja,
        "Total de unidades",
        totalUnidades
    );

    const fecha = new Date().toISOString().slice(0, 10);

    const identificador = idSucursal === null
        ? "General"
        : `Sucursal_${idSucursal}`;

    await guardarExcel(
        libro,
        `BlueZone_Inventario_${identificador}_${fecha}.xlsx`
    );
};

// Generar el reporte detallado de movimientos
export const exportarMovimientos = async (
    usuario,
    movimientos,
    sucursales,
    idSucursal = null
) => {

    if (!usuario || !usuario.activo) {
        throw new Error("Acceso no autorizado");
    }

    const administrador = esAdministrador(usuario);

    if (!administrador) {
        idSucursal = usuario.idSucursal;
    }

    const movimientosPermitidos =
        obtenerMovimientosPermitidos(usuario, movimientos);

    const movimientosFiltrados = movimientosPermitidos.filter(item =>

        idSucursal === null ||
        item.idOrigen === idSucursal ||
        item.idDestino === idSucursal
    );

    const sucursal = sucursales.find(
        item => item.id === idSucursal
    );

    if (idSucursal !== null && !sucursal) {
        throw new Error("Sucursal no encontrada");
    }
    // Cargar ExcelJS según la plataforma al generar el reporte
    const ExcelJS = Platform.OS === "web"
        ? require('exceljs/dist/exceljs.min.js')
        : require('exceljs/dist/exceljs.bare.min.js');
    const libro = new ExcelJS.Workbook();

    libro.creator = "Blue Zone";
    libro.created = new Date();

    const hoja = libro.addWorksheet("Movimientos");

    const columnas = [
        { titulo: "ID", ancho: 10 },
        { titulo: "Fecha y hora", ancho: 27 },
        { titulo: "Tipo", ancho: 28 },
        { titulo: "Material", ancho: 25 },
        { titulo: "Cantidad", ancho: 15 },
        { titulo: "Origen", ancho: 30 },
        { titulo: "Destino", ancho: 30 },
        { titulo: "Responsable", ancho: 23 },
        { titulo: "Rol", ancho: 24 },
        { titulo: "Detalle", ancho: 30 },
        { titulo: "Stock anterior origen", ancho: 23 },
        { titulo: "Stock actual origen", ancho: 23 },
        { titulo: "Stock anterior destino", ancho: 23 },
        { titulo: "Stock actual destino", ancho: 23 }
    ];

    prepararHoja(
        hoja,
        "REPORTE DE MOVIMIENTOS",
        sucursal?.nombre || "Todas las sucursales",
        usuario,
        columnas
    );

    movimientosFiltrados.forEach(item => {

        let tipo = item.tipo;

        if (item.detalle === "Registro de material") {
            tipo = "Registro de material";
        }

        if (!administrador && item.tipo === "Transferencia") {

            tipo = item.idDestino === usuario.idSucursal
                ? "Transferencia recibida"
                : "Transferencia enviada";
        }

        const mostrarOrigen = administrador ||
            item.idOrigen === usuario.idSucursal;

        const mostrarDestino = administrador ||
            item.idDestino === usuario.idSucursal;

        // Mostrar únicamente los stocks autorizados
        const anteriorOrigen = mostrarOrigen && item.idOrigen !== null
            ? item.stockAnteriorOrigen ?? item.stockAnterior ?? ""
            : "";

        const actualOrigen = mostrarOrigen && item.idOrigen !== null
            ? item.stockActualOrigen ?? item.stockActual ?? ""
            : "";

        const anteriorDestino = mostrarDestino && item.idDestino !== null
            ? item.stockAnteriorDestino ?? item.stockAnterior ?? ""
            : "";

        const actualDestino = mostrarDestino && item.idDestino !== null
            ? item.stockActualDestino ?? item.stockActual ?? ""
            : "";

        const fila = agregarFila(hoja, [
            item.id,
            item.fecha,
            tipo,
            item.material,
            item.cantidad,
            item.origen,
            item.destino,
            item.usuario || "No registrado",
            item.rolUsuario === "administrador"
                ? "Administrador"
                : item.rolUsuario === "usuario"
                    ? "Usuario de sucursal"
                    : "No registrado",
            item.detalle || item.tipo,
            anteriorOrigen,
            actualOrigen,
            anteriorDestino,
            actualDestino
        ]);

        const color = item.tipo === "Consumo"
            ? rojo
            : item.tipo === "Entrada" ||
                tipo === "Transferencia recibida"
                ? verde
                : azul;

        fila.getCell(3).font = {
            bold: true,
            color: { argb: color }
        };
    });

    hoja.autoFilter = {
        from: "A7",
        to: {
            row: Math.max(7, hoja.lastRow.number),
            column: columnas.length
        }
    };

    const entradas = movimientosFiltrados.filter(
        item => item.tipo === "Entrada" &&
            item.detalle !== "Registro de material"
    ).length;

    const consumos = movimientosFiltrados.filter(
        item => item.tipo === "Consumo"
    ).length;

    const transferencias = movimientosFiltrados.filter(
        item => item.tipo === "Transferencia"
    ).length;

    const registros = movimientosFiltrados.filter(
        item => item.detalle === "Registro de material"
    ).length;

    hoja.addRow([]);

    agregarResumen(
        hoja,
        "Total de movimientos",
        movimientosFiltrados.length
    );

    agregarResumen(hoja, "Entradas", entradas);
    agregarResumen(hoja, "Consumos", consumos);
    agregarResumen(hoja, "Transferencias", transferencias);
    agregarResumen(hoja, "Registros de materiales", registros);

    const fecha = new Date().toISOString().slice(0, 10);

    const identificador = idSucursal === null
        ? "General"
        : `Sucursal_${idSucursal}`;

    await guardarExcel(
        libro,
        `BlueZone_Movimientos_${identificador}_${fecha}.xlsx`
    );
};