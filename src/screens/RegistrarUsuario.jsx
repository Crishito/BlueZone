import { useState, useRef } from 'react';

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet
} from 'react-native';

import Boton from '../components/Boton';
import CampoTexto from '../components/CampoTexto';
import Mensaje from '../components/Mensaje';

import {
    esAdministrador,
    obtenerSucursalesActivas
} from '../utils/permisos';

import {
    registrarUsuarioFirebase
} from '../utils/gestionUsuarios';

import { colores } from '../styles/colores';

const RegistrarUsuario = ({
    usuarioActual,
    usuarios,
    sucursales
}) => {

    const [usuario, setUsuario] = useState("");
    const [contrasena, setContrasena] = useState("");
    const [confirmarContrasena, setConfirmarContrasena] = useState("");
    const [idSucursal, setIdSucursal] = useState(null);

    const [mensaje, setMensaje] = useState("");
    const [error, setError] = useState(false);
    const [procesando, setProcesando] = useState(false);

    const ocupado = useRef(false);

    const administrador = esAdministrador(usuarioActual);

    const sucursalesActivas = obtenerSucursalesActivas(
        sucursales
    );

    const registrarUsuario = async () => {

        if (ocupado.current) {
            return;
        }

        setError(true);
        setMensaje("");

        if (!administrador) {
            setMensaje("Acceso no autorizado");
            return;
        }

        const nombreUsuario = usuario.trim().toLowerCase();

        if (
            !nombreUsuario ||
            !contrasena.trim() ||
            !confirmarContrasena.trim()
        ) {
            setMensaje("Complete todos los campos");
            return;
        }

        // Validar el formato del nombre de usuario
        if (!/^[a-z0-9_]{3,40}$/.test(nombreUsuario)) {

            setMensaje(
                "Utilice letras, números o guion bajo"
            );

            return;
        }

        if (contrasena.length < 8) {

            setMensaje(
                "La contraseña debe tener mínimo 8 caracteres"
            );

            return;
        }

        if (contrasena !== confirmarContrasena) {
            setMensaje("Las contraseñas no coinciden");
            return;
        }

        const sucursal = sucursalesActivas.find(
            item => item.id === idSucursal
        );

        if (!sucursal) {
            setMensaje("Seleccione sucursal");
            return;
        }

        // Validar que el usuario no esté registrado
        const existeUsuario = usuarios.some(item =>
            item.usuario.trim().toLowerCase() ===
            nombreUsuario
        );

        if (existeUsuario) {
            setMensaje("El usuario ya existe");
            return;
        }

        ocupado.current = true;
        setProcesando(true);

        try {

            const resultado = await registrarUsuarioFirebase(
                nombreUsuario,
                contrasena,
                sucursal.id
            );

            // Limpiar los datos después del registro
            setUsuario("");
            setContrasena("");
            setConfirmarContrasena("");
            setIdSucursal(null);

            setError(false);
            setMensaje(resultado.mensaje);

        } catch (error) {

            console.log("Error al registrar usuario:", error.code);

            setError(true);

            if (error.code === "auth/email-already-in-use") {

                setMensaje("La cuenta de usuario ya existe");

            } else if (error.code === "auth/weak-password") {

                setMensaje("La contraseña no es segura");

            } else if (error.code === "permission-denied") {

                setMensaje("Acceso no autorizado");

            } else if (
                error.code === "unavailable" ||
                error.code === "auth/network-request-failed"
            ) {

                setMensaje("Error de conexión");

            } else if (error.code) {

                setMensaje("Error al registrar usuario");

            } else {

                setMensaje(error.message);
            }

        } finally {

            ocupado.current = false;
            setProcesando(false);
        }
    };

    if (!administrador) {

        return (

            <View style={styles.container}>

                <Mensaje
                    texto="Acceso no autorizado"
                    error
                />

            </View>
        );
    }

    return (

        <ScrollView
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
        >

            <View style={styles.cabecera}>

                <Text style={styles.titulo}>
                    Registrar usuario
                </Text>

                <Text style={styles.subtitulo}>
                    Crear una cuenta de acceso
                </Text>

            </View>

            <View style={styles.contenido}>

                <View style={styles.tarjeta}>

                    <Text style={styles.tituloFormulario}>
                        Datos del usuario
                    </Text>

                    <Text style={styles.label}>
                        Nombre de usuario
                    </Text>

                    <CampoTexto
                        placeholder="Usuario"
                        value={usuario}
                        autoCapitalize="none"
                        onChangeText={texto => {

                            if (!ocupado.current) {
                                setUsuario(texto);
                                setMensaje("");
                            }
                        }}
                    />

                    <Text style={styles.label}>
                        Contraseña
                    </Text>

                    <CampoTexto
                        placeholder="Mínimo 8 caracteres"
                        value={contrasena}
                        autoCapitalize="none"
                        secureTextEntry={true}
                        onChangeText={texto => {

                            if (!ocupado.current) {
                                setContrasena(texto);
                                setMensaje("");
                            }
                        }}
                    />

                    <Text style={styles.label}>
                        Confirmar contraseña
                    </Text>

                    <CampoTexto
                        placeholder="Confirmar contraseña"
                        value={confirmarContrasena}
                        autoCapitalize="none"
                        secureTextEntry={true}
                        onChangeText={texto => {

                            if (!ocupado.current) {
                                setConfirmarContrasena(texto);
                                setMensaje("");
                            }
                        }}
                    />

                    <View style={styles.rol}>

                        <Text style={styles.labelRol}>
                            Rol asignado
                        </Text>

                        <Text style={styles.valorRol}>
                            Usuario de sucursal
                        </Text>

                    </View>

                    <Text style={styles.label}>
                        Asignar sucursal
                    </Text>

                    {sucursalesActivas.map(item => (

                        <TouchableOpacity
                            key={item.id}
                            style={[
                                styles.sucursal,
                                idSucursal === item.id &&
                                styles.seleccionada
                            ]}
                            onPress={() => {

                                if (!ocupado.current) {
                                    setIdSucursal(item.id);
                                    setMensaje("");
                                }
                            }}
                        >

                            <View style={styles.informacion}>

                                <Text style={styles.nombreSucursal}>
                                    {item.nombre}
                                </Text>

                                <Text style={styles.ubicacion}>
                                    {item.ubicacion}
                                </Text>

                            </View>

                            <Text style={styles.indicador}>

                                {idSucursal === item.id
                                    ? "✓"
                                    : "○"}

                            </Text>

                        </TouchableOpacity>

                    ))}

                    {sucursalesActivas.length === 0 && (

                        <Mensaje
                            texto="Sin sucursales disponibles"
                            error
                        />

                    )}

                    <View style={styles.boton}>

                        <Boton
                            titulo={procesando
                                ? "Registrando..."
                                : "Registrar usuario"}
                            onPress={registrarUsuario}
                        />

                    </View>

                    <Mensaje
                        texto={mensaje}
                        error={error}
                    />

                </View>

            </View>

        </ScrollView>
    );
};

export default RegistrarUsuario;

const styles = StyleSheet.create({

    container: {
        flexGrow: 1,
        backgroundColor: colores.fondo
    },

    cabecera: {
        backgroundColor: colores.oscuro,
        padding: 25,
        borderBottomLeftRadius: 25,
        borderBottomRightRadius: 25
    },

    titulo: {
        fontSize: 26,
        fontWeight: 'bold',
        color: colores.blanco
    },

    subtitulo: {
        fontSize: 15,
        color: colores.seleccionado,
        marginTop: 8
    },

    contenido: {
        padding: 20
    },

    tarjeta: {
        backgroundColor: colores.blanco,
        borderRadius: 18,
        padding: 20,
        elevation: 3,
        shadowColor: colores.oscuro,
        shadowOffset: {
            width: 0,
            height: 2
        },
        shadowOpacity: 0.10,
        shadowRadius: 5
    },

    tituloFormulario: {
        fontSize: 21,
        fontWeight: 'bold',
        color: colores.oscuro,
        marginBottom: 20
    },

    label: {
        fontSize: 15,
        fontWeight: 'bold',
        color: colores.oscuro,
        marginTop: 10,
        marginBottom: 8
    },

    rol: {
        backgroundColor: colores.fondo,
        padding: 15,
        borderRadius: 12,
        marginVertical: 15
    },

    labelRol: {
        color: colores.secundario,
        fontSize: 13
    },

    valorRol: {
        color: colores.primario,
        fontSize: 16,
        fontWeight: 'bold',
        marginTop: 5
    },

    sucursal: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: colores.fondo,
        backgroundColor: colores.fondo,
        marginBottom: 12
    },

    seleccionada: {
        backgroundColor: colores.seleccionado,
        borderColor: colores.primario
    },

    informacion: {
        flex: 1
    },

    nombreSucursal: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colores.oscuro
    },

    ubicacion: {
        fontSize: 13,
        color: colores.secundario,
        marginTop: 5
    },

    indicador: {
        fontSize: 23,
        color: colores.primario,
        fontWeight: 'bold',
        marginLeft: 10
    },

    boton: {
        marginTop: 15
    }
});