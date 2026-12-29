// Error na may kasamang HTTP status. Itinatapon ito ng services; ang app.js ang nagpapadala
// nito sa browser bilang {"error": "mensahe"} na may tamang status.
export class AppError extends Error {
  // code ay opsyonal: machine-readable na dahilan para malaman ng frontend kung ano ang gagawin
  // (halimbawa: "EMAIL_NOT_VERIFIED").
  constructor(status, message, code) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}
