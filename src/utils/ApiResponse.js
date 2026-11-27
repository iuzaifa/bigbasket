class ApiResponse {
  // Standardize successful API responses and include pagination metadata when supplied.
  constructor(message, data, meta) {
    this.success = true;
    this.message = message;
    this.data = data;
    if (meta) this.meta = meta;
  }
}

module.exports = ApiResponse;
