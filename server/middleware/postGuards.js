import { POST_ERROR_CODES } from "../constants/errorCodes.js";
import { getOwnPostBySlug } from "../db/post.js";
import { AppError } from "../lib/errorUtils.js";

function handleGuardError(error, res) {
  if (error instanceof AppError) {
    const messages = {
      [POST_ERROR_CODES.POST_NOT_FOUND]: "Post not found.",
      [POST_ERROR_CODES.UNAUTHORIZED]:
        "You do not have permission to access this post.",
    };
    return res.status(error.statusCode).json({
      success: false,
      message:
        messages[error.errorCode] || "Something went wrong. Please try again.",
      errors: [],
    });
  }

  console.error("[POST GUARD]", error);
  return res.status(500).json({
    success: false,
    message: "Internal server error. Please try again.",
    errors: [],
  });
}

// For read operations: GET /:slug/manage, GET /:slug/edit
async function postReadGuard(req, res, next) {
  const { slug } = req.params;
  const { id: userId } = req.user;

  try {
    req.post = await getOwnPostBySlug(slug, userId);
    return next();
  } catch (error) {
    return handleGuardError(error, res);
  }
}

// For mutation operations: PATCH /:slug/status, PATCH /:slug, DELETE /:slug
async function postMutationGuard(req, res, next) {
  const { slug } = req.params;
  const { id: userId } = req.user;

  try {
    req.post = await getOwnPostBySlug(slug, userId);
    return next();
  } catch (error) {
    return handleGuardError(error, res);
  }
}

export { postReadGuard, postMutationGuard };
