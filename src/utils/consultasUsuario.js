import {
    collection,
    query,
    where,
    or,
    onSnapshot
} from 'firebase/firestore';

import { db } from '../config/firebase';

// Consultar únicamente los movimientos de una sucursal
export const escucharMovimientosSucursal = (
    idSucursal,
    actualizar,
    manejarError
) => {

    const referencia = query(

        collection(db, "movimientos"),

        or(
            where("idOrigen", "==", idSucursal),
            where("idDestino", "==", idSucursal)
        )
    );

    return onSnapshot(

        referencia,

        consulta => {

            const movimientos = consulta.docs.map(documento => {

                const datos = documento.data();

                const fecha = datos.fecha?.toDate?.();

                return {

                    ...datos,

                    id: documento.id,

                    fecha: fecha
                        ? fecha.toLocaleString("es-EC", {
                            timeZone: "America/Guayaquil"
                        })
                        : "Pendiente",

                    fechaOrden: fecha
                        ? fecha.getTime()
                        : 0
                };
            });

            // Ordenar desde el movimiento más reciente
            movimientos.sort(
                (a, b) => b.fechaOrden - a.fechaOrden
            );

            actualizar(movimientos);
        },

        manejarError
    );
};