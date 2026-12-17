import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import {
    House,
    Store,
    Plus,
    ArrowLeftRight,
    Users
} from 'lucide-react-native';

import Home from '../screens/Home';
import Sucursales from '../screens/Sucursales';
import RegistrarMaterial from '../screens/RegistrarMaterial';
import Movimientos from '../screens/Movimientos';
import Usuarios from '../screens/Usuarios';

import {
    esAdministrador,
    obtenerSucursalesActivas,
    obtenerSucursalesPermitidas,
    obtenerMovimientosPermitidos
} from '../utils/permisos';

import { colores } from '../styles/colores';

const Tab = createBottomTabNavigator();

const TabNavigator = ({
    usuarioActual,
    usuarios,
    sucursales,
    materiales,
    movimientos,
    cerrarSesion
}) => {

    const administrador = esAdministrador(usuarioActual);

    const sucursalesActivas = obtenerSucursalesActivas(sucursales);

    const sucursalesPermitidas = obtenerSucursalesPermitidas(
        usuarioActual,
        sucursales
    );

    const movimientosPermitidos = obtenerMovimientosPermitidos(
        usuarioActual,
        movimientos
    );

    const iconos = {

        Home: House,
        Sucursales: Store,
        RegistrarMaterial: Plus,
        Movimientos: ArrowLeftRight,
        Usuarios: Users
    };

    return (

        <Tab.Navigator
            initialRouteName="Home"

            screenOptions={({ route }) => ({

                headerStyle: {
                    backgroundColor: colores.oscuro
                },

                headerTintColor: colores.blanco,
                headerTitleAlign: 'center',
                headerShadowVisible: false,

                tabBarStyle: {
                    backgroundColor: colores.oscuro,
                    borderTopWidth: 0,
                    paddingTop: 5
                },

                tabBarActiveTintColor: colores.celeste,
                tabBarInactiveTintColor: colores.seleccionado,

                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: '500'
                },

                // Mostrar el icono correspondiente
                tabBarIcon: ({ color }) => {

                    const Icono = iconos[route.name];

                    return (
                        <Icono
                            size={22}
                            color={color}
                            strokeWidth={1.8}
                        />
                    );
                }
            })}
        >

            <Tab.Screen
                name="Home"
                options={{
                    title: "Inicio",
                    headerShown: false
                }}
            >
                {props => (

                    <Home
                        {...props}
                        usuarioActual={usuarioActual}
                        sucursales={sucursalesActivas}
                        cerrarSesion={cerrarSesion}
                    />

                )}
            </Tab.Screen>

            <Tab.Screen
                name="Sucursales"
                options={{ title: "Sucursales" }}
            >
                {props => (

                    <Sucursales
                        {...props}
                        usuarioActual={usuarioActual}
                        sucursales={sucursalesActivas}
                        materiales={administrador ? materiales : []}
                        soloLectura={!administrador}
                    />

                )}
            </Tab.Screen>

            {/* Ambos roles pueden registrar materiales */}
            <Tab.Screen
                name="RegistrarMaterial"
                options={{
                    title: "Registrar material",
                    tabBarLabel: "Registrar"
                }}
            >
                {props => (

                    <RegistrarMaterial
                        {...props}
                        usuarioActual={usuarioActual}
                        sucursales={sucursalesPermitidas}
                        materiales={materiales}
                    />

                )}
            </Tab.Screen>

            <Tab.Screen
                name="Movimientos"
                options={{ title: "Movimientos" }}
            >
                {props => (

                    <Movimientos
                        {...props}
                        usuarioActual={usuarioActual}
                        sucursales={sucursales}
                        movimientos={movimientosPermitidos}
                    />

                )}
            </Tab.Screen>

            {/* Gestión de usuarios exclusiva del administrador */}
            {administrador && (

                <Tab.Screen
                    name="Usuarios"
                    options={{ title: "Usuarios" }}
                >
                    {props => (

                        <Usuarios
                            {...props}
                            usuarioActual={usuarioActual}
                            usuarios={usuarios}
                            sucursales={sucursales}
                        />

                    )}
                </Tab.Screen>

            )}

        </Tab.Navigator>
    );
};

export default TabNavigator;