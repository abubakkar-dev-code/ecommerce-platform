import rateLimit from "express-rate-limit";

export const emailVerificationLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false });

export const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false });

export const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: "Too many password reset requests. Please try again later.",
  standardHeaders: true,

  legacyHeaders: false,
});

export const aiRateLimiter=rateLimit({
  windowMs:60*1000,
  limit:3,
  message:"Too many AI request,please try again later",
  keyGenerator:(req)=>String(req.user?.userId)
})