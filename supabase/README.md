# Conectar Rutina con Supabase

Pasos para guardar los entrenos en la nube y verlos en los dos móviles. Se hace una sola vez y lo hace quien administra el repo. Son unos 10 minutos.

Hasta que no se completen, la app funciona como siempre, con los datos solo en cada navegador.

## 1. Crear el proyecto

1. Entra en <https://supabase.com>, crea una cuenta y luego un proyecto (plan **Free**). Elige una región de Europa, por ejemplo Frankfurt o París.
2. Guarda la contraseña de la base de datos en tu gestor de contraseñas. La app no la usa, pero el panel la puede pedir.

## 2. Crear las tablas

1. En el panel: **SQL Editor** → **New query**.
2. Pega todo el contenido de [`schema.sql`](schema.sql) y pulsa **Run**. Debe terminar con «Success. No rows returned».

Se puede volver a ejecutar sin romper nada, por ejemplo si se cambia el archivo más adelante.

**Cuando `schema.sql` cambia** (por ejemplo, al añadir colores y fotos de perfil), vuelve a pegarlo entero y ejecútalo **antes** de publicar la nueva versión de la web. Si no, la nube rechaza los cambios de las personas y la sincronización se queda en error hasta que se ejecute.

## 3. Login: solo vosotros dos

En **Authentication**:

1. **Sign In / Providers → Email**: activado, con **Confirm email** activado. Contraseña mínima: 10 caracteres.
2. **Users → Add user → Create new user**: crea una cuenta para cada persona con su email y una contraseña. Marca **Auto Confirm User** para no tener que confirmar por correo.
3. **Sign In / Providers**: desactiva **Allow new users to sign up**. Así nadie más puede crearse una cuenta, aunque la web sea pública.
4. **URL Configuration → Site URL**: `https://miguelruizmolina03.github.io/Rutina/`.
5. **URL Configuration → Redirect URLs**: añade `https://miguelruizmolina03.github.io/Rutina/**` (y `http://localhost:5173/Rutina/**` para probar en local). Sin esto, el enlace de «¿Olvidaste la contraseña?» no vuelve a la app.

Contraseña olvidada: en la pantalla de entrar, **¿Olvidaste la contraseña?** envía un enlace por email. Hay que abrirlo en el mismo móvil y navegador donde se pidió. El correo lo manda Supabase con su servidor de prueba, que solo deja unos pocos por hora; si hace falta más, se configura un SMTP propio en **Authentication → Emails**. También se puede cambiar desde el panel: **Users** → el usuario → **Reset password**.

## 4. Conectar la web

Copia:

- la **Project URL** (`https://xxxx.supabase.co`): botón **Connect** de la barra superior, o **Project Settings → Data API**. También se saca de la dirección del panel: `supabase.com/dashboard/project/<ref>` → `https://<ref>.supabase.co`;
- la clave **publishable** (`sb_publishable_…`), en **Project Settings → API Keys**. Si tu proyecto solo muestra las claves antiguas, usa la **anon**.

**Nunca** copies la clave `secret` ni la `service_role`: saltan todas las protecciones.

En GitHub: **Settings → Secrets and variables → Actions → pestaña Variables → New repository variable**, y crea dos:

| Nombre | Valor |
|---|---|
| `SUPABASE_URL` | la Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | la clave publishable |

Van como *variables* y no como *secrets* porque son públicas por diseño: acaban dentro de la web y cualquiera puede verlas. Quien protege los datos son las políticas de seguridad del paso 2.

Después: **Actions → Publicar en GitHub Pages → Run workflow** (o cualquier push a `main`).

Para probar en tu ordenador: copia `.env.example` como `.env.local`, rellena los dos valores y ejecuta `npm run dev`.

## 5. Empezar a usarla

La app no se puede usar sin entrar: lo primero que aparece es la pantalla de login.

**Cada cuenta es una persona.** Las personas del espacio son sus cuentas: al crear el espacio o unirse, se crea la persona de esa cuenta con el nombre del email (por ejemplo, `miguel.ruiz@…` → «Miguel»). Cada uno ve los entrenos de todos, pero solo puede cambiar los suyos: su nombre, color y foto, y sus sesiones y series. Lo impone Supabase (RLS), no solo la app.

1. **Primer móvil**: entrar → **Crear espacio**. Los entrenos de la persona que estaba elegida en el móvil pasan a esa cuenta.
2. Ahí aparece un **código** de 12 caracteres. Pásaselo a la otra persona.
3. **Segundo móvil**: entrar con su cuenta → escribir el código en la pantalla del espacio → **Unirme**.
   - Si ese móvil no tenía entrenos, recibe los del espacio y listo.
   - Si tenía, pregunta: **Juntar con la nube** (recomendado) o **Usar solo lo de la nube**. Al juntar, los entrenos de la persona elegida en ese móvil pasan a su cuenta; los de otras personas del móvil no se suben (se guarda una copia aparte).

A partir de ahí cada serie se guarda al momento en el móvil y se sube en un par de segundos. Sin cobertura en el gimnasio no pasa nada: se sube sola al volver la red. Lo que apunta el otro aparece al abrir la app, al volver a ella o cada 30 segundos mientras está abierta.

**Cerrar sesión** (Ajustes → Cuenta y sincronización) borra los entrenos guardados en ese móvil; lo subido sigue en la nube y vuelve al entrar. Si quedan cambios sin subir, avisa antes. Sin red, si ya se había entrado antes en ese móvil, la app abre con lo guardado.

## Cómo funciona

```
Móvil ──(guarda al instante)──▶ localStorage
  │
  └──(por detrás, cuando hay red)──▶ Supabase: spaces · space_members · profiles · sessions · set_logs · reactions
```

- **Espacio:** los datos pertenecen a un espacio y cada cuenta es miembro de uno. Las políticas RLS dejan leer a los miembros y escribir a cada uno solo lo suyo (`profiles.id` = id de la cuenta).
- **Personas = cuentas:** al ejecutar `schema.sql`, lo que no es de ningún miembro (personas de antes, o de quien se fue a otro espacio) se marca como borrado con sus sesiones y series.
- **Nada se borra de verdad:** borrar una serie le pone `deleted_at`, para que el borrado llegue también al otro móvil.
- **Conflictos:** no los hay entre cuentas, porque cada una solo escribe lo suyo. Si la misma cuenta cambia lo mismo en dos móviles, gana el último en guardarse.
- El tema (claro u oscuro) y quién está seleccionado arriba son de cada móvil y no se sincronizan.

## A tener en cuenta

- **Pausa por inactividad:** en el plan gratuito, el proyecto se pausa tras 7 días sin uso. Se reactiva desde el panel sin perder datos; mientras tanto la app sigue funcionando en local y sube todo al volver.
- **Copias:** el plan gratuito no hace copias automáticas. Ajustes → Exportar copia sigue funcionando y guarda todo.
- **Dashboard (fase 3):** las tablas ya están pensadas para consultas SQL (evolución de pesos, volumen semanal…).
