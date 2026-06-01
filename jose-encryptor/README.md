# jose-encryptor

Función AWS Lambda que encripta payloads JSON al formato **JWE (JSON Web Encryption)** usando RSA-OAEP y A256GCM.

## Arquitectura

```
Cliente → Lambda → Secrets Manager → librería jose → Token JWE
```

### Flujo

1. Recibe un payload JSON
2. Valida la entrada (debe ser un objeto JSON no nulo, máx. 256KB)
3. Obtiene la llave pública RSA desde AWS Secrets Manager (con caché)
4. Encripta el payload usando la librería `jose` (RSA-OAEP + A256GCM)
5. Retorna el token JWE compacto

### Dependencias

- `jose` — Librería JOSE (JSON Object Signing and Encryption)
- `@aws-sdk/client-secrets-manager` — AWS SDK para Secrets Manager
- `cross-env` — Soporte para variables de entorno multiplataforma

## Despliegue

### Variables de Entorno

| Variable | Descripción | Requerida |
|----------|-------------|-----------|
| `SECRET_NAME` | Nombre del secreto en Secrets Manager con la llave pública RSA | Sí |

### Formato del Secreto

El secreto puede almacenarse como:
- **Texto PEM**: La llave pública en formato PEM directamente
- **Objeto JSON**: `{ "publicKey": "-----BEGIN PUBLIC KEY-----..." }`

## API

### Entrada

```json
{
  "userId": "12345",
  "email": "user@example.com"
}
```

### Respuesta exitosa (200)

```
eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00ifQ...
```

### Respuesta de error (400/500)

```json
{
  "statusCode": 400,
  "error": "InvalidInput",
  "message": "Payload must be a JSON object"
}
```

## Pruebas

```bash
npm test
npm run test:unit
npm run test:property
npm run test:coverage
```

### Resultados

```
Test Suites: 6 passed, 6 total
Tests:       48 passed, 48 total
```

### Cobertura

| Archivo             | % Stmts | % Branch | % Funcs | % Lines |
|---------------------|---------|----------|---------|---------|
| encryption-service  |   88.88 |       75 |     100 |   88.88 |
| error-handler       |     100 |     91.3 |     100 |     100 |
| index               |   95.65 |      100 |     100 |   95.65 |
| input-validator     |     100 |      100 |     100 |     100 |
| key-manager         |     100 |       95 |     100 |     100 |
| **Total**           |**97.61**| **93.93**| **100** |**97.59**|

### Evidencia de ejecución de tests

![Ejecución de tests](evidence/test-results.png)

```
PASS tests/property/encryption-properties.test.js
PASS tests/unit/encryption-service.test.js
PASS tests/unit/key-manager.test.js
PASS tests/unit/index.test.js
PASS tests/unit/error-handler.test.js
PASS tests/unit/input-validator.test.js
Test Suites: 6 passed, 6 total
Tests:       48 passed, 48 total
Time:        1.398 s
```

## Evidencia de funcionamiento

### Payload de entrada

```json
{"userId":"12345","email":"user@example.com"}
```

### JWE de salida

```
eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00ifQ.kJ-DVq0lx2We8LPk05OeFjQQH1SvO7L-Ed-ZINAbzI9R36WRmSEnTVCFZcXpFOty7Xr0hHWwwE-GyfmvnpcawcgrIJ0fTH06lRdSj3dDWpDGHrUNptQzqhvP8LmWk4wYVhvU2Yqj3q2EGGKCWYrH0qDV7AUGuV-_C2nWEx-U-nqyvi5UQ5eRbMsvG7PnBFzeK9uKqCnycE4_pjzC0eUyiQlKBLlIoHQCCQ8jLqmitZ0O52FslP_lcHXDhFaCWJTTWZiVKTFnbL0gaM6vJRH3ZWoNHOlhUSGi_JJbuRWAKtiSuBn2Or6ZqIuPNn8Xiwso37HGBtukiMZIefabTeAOOw.qPtFfcRk4rfZyjju.K7XrsM7g1T5eTvTD3ZP23VUl9Hts1r7eTpFCsa7NpOnWPvaV53bmjKMn5l-N.qcqUZgX7_uWZOuBmZXC-ww
```

![Encriptación - captura](evidence/encryptor-operation.png)

## Generación de llaves

```bash
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
```

Almacenar la **llave pública** en AWS Secrets Manager para el encryptor.
Almacenar la **llave privada** en AWS Secrets Manager para el decryptor.

## Spec-Driven Development

Esta lambda fue desarrollada siguiendo la metodología Spec-Driven Development:

- `.kiro/specs/requirements.md` — Requerimientos funcionales
- `.kiro/specs/design.md` — Arquitectura y decisiones de diseño
- `.kiro/specs/tasks.md` — Desglose de tareas y progreso
