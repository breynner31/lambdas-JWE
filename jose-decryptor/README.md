# jose-decryptor

Función AWS Lambda que desencripta tokens **JWE (JSON Web Encryption)** de vuelta a payloads JSON usando una llave privada RSA.

## Arquitectura

```
Cliente → Lambda → Secrets Manager → librería jose → Payload JSON
```

### Flujo

1. Recibe un token JWE
2. Valida la entrada (debe ser un string no vacío, máx. 10K caracteres)
3. Obtiene la llave privada RSA desde AWS Secrets Manager (con caché)
4. Valida la llave privada (formato PEM, módulo RSA 2048–4096 bits)
5. Desencripta el token JWE usando la librería `jose`
6. Retorna el payload JSON original

### Dependencias

- `jose` — Librería JOSE (JSON Object Signing and Encryption)
- `@aws-sdk/client-secrets-manager` — AWS SDK para Secrets Manager
- `cross-env` — Soporte para variables de entorno multiplataforma

## Despliegue

### Variables de Entorno

| Variable | Descripción | Requerida |
|----------|-------------|-----------|
| `SECRET_NAME` | Nombre del secreto en Secrets Manager con la llave privada RSA | Sí |

### Formato del Secreto

El secreto puede almacenarse como:
- **Texto PEM**: La llave privada en formato PEM directamente
- **Objeto JSON**: `{ "privateKey": "-----BEGIN PRIVATE KEY-----..." }`

## API

### Entrada

```
eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00ifQ...
```

### Respuesta exitosa (200)

```json
{
  "statusCode": 200,
  "payload": {
    "userId": "12345",
    "email": "user@example.com"
  }
}
```

### Respuesta de error (400/500)

```json
{
  "statusCode": 400,
  "error": "DECRYPTION_ERROR",
  "message": "JWE decryption failure"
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
Test Suites: 7 passed, 7 total
Tests:       53 passed, 53 total
```

### Cobertura

| Archivo             | % Stmts | % Branch | % Funcs | % Lines |
|---------------------|---------|----------|---------|---------|
| decryption-service  |     100 |    91.66 |     100 |     100 |
| error-formatter     |     100 |      100 |     100 |     100 |
| index               |   88.88 |    67.85 |     100 |   88.88 |
| input-validator     |     100 |      100 |     100 |     100 |
| key-manager         |      96 |    91.89 |     100 |   95.91 |
| **Total**           |**95.53**|  **85.05**| **100**|**95.45**|

### Evidencia de ejecución de tests

![Ejecución de tests](evidence/test-results.png)

```
PASS tests/integration/round-trip.test.js
PASS tests/property/decryption-properties.test.js
PASS tests/unit/key-manager.test.js
PASS tests/unit/index.test.js
PASS tests/unit/input-validator.test.js
PASS tests/unit/decryption-service.test.js
PASS tests/unit/error-formatter.test.js
Test Suites: 7 passed, 7 total
Tests:       53 passed, 53 total
Time:        1.661 s
```

## Validación de llave

La lambda valida la llave privada antes de usarla:

1. **Formato PEM**: Debe comenzar con `-----BEGIN PRIVATE KEY-----` o `-----BEGIN RSA PRIVATE KEY-----`
2. **Tamaño**: El módulo RSA debe estar entre 2048 y 4096 bits

## Evidencia de funcionamiento

### Token JWE de entrada

```
eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00ifQ.kJ-DVq0lx2We8LPk05OeFjQQH1SvO7L-Ed-ZINAbzI9R36WRmSEnTVCFZcXpFOty7Xr0hHWwwE-GyfmvnpcawcgrIJ0fTH06lRdSj3dDWpDGHrUNptQzqhvP8LmWk4wYVhvU2Yqj3q2EGGKCWYrH0qDV7AUGuV-_C2nWEx-U-nqyvi5UQ5eRbMsvG7PnBFzeK9uKqCnycE4_pjzC0eUyiQlKBLlIoHQCCQ8jLqmitZ0O52FslP_lcHXDhFaCWJTTWZiVKTFnbL0gaM6vJRH3ZWoNHOlhUSGi_JJbuRWAKtiSuBn2Or6ZqIuPNn8Xiwso37HGBtukiMZIefabTeAOOw.qPtFfcRk4rfZyjju.K7XrsM7g1T5eTvTD3ZP23VUl9Hts1r7eTpFCsa7NpOnWPvaV53bmjKMn5l-N.qcqUZgX7_uWZOuBmZXC-ww
```

### Payload desencriptado

```json
{"statusCode":200,"payload":{"userId":"12345","email":"user@example.com"}}
```

![Desencriptación - captura](evidence/decryptor-operation.png)

## Spec-Driven Development

Esta lambda fue desarrollada siguiendo la metodología Spec-Driven Development:

- `.kiro/specs/requirements.md` — Requerimientos funcionales
- `.kiro/specs/design.md` — Arquitectura y decisiones de diseño
- `.kiro/specs/tasks.md` — Desglose de tareas y progreso
