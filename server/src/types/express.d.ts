declare namespace Express {
  interface Request {
    user?: {
      id: string;
      role: "patient" | "doctor" | "donor" | "ngo" | "admin";
    };
  }
}
