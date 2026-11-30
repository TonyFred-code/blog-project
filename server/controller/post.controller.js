import {
  POST_ERROR_CODES,
  PRISMA_ERROR_CODES,
} from "../constants/errorCodes.js";
import {
  createPost as createPostDB,
  getPosts as getPostsDB,
  updatePost as updatePostDB,
  deletePost as deletePostDB,
  updatePostStatus as updatePostStatusDB,
  getPostForView,
} from "../db/post.js";
import { PostStatus, Prisma } from "../generated/prisma/index.js";
import { AppError } from "../lib/errorUtils.js";
import {
  generateHashedSlug,
  isValidPostStatusTransition,
} from "../lib/postUtils.js";

// Change post status to either DRAFT, PUBLISHED OR UNPUBLISHED
async function updatePostStatus(req, res) {
  const { slug } = req.params;
  const post = req.post;
  const currentStatus = post.status;
  const { status } = req.body;
  const { id: userId } = req.user;

  if (!isValidPostStatusTransition(currentStatus, status)) {
    return res.status(400).json({
      success: false,
      message: "The status upgrade requested is invalid. Please check again.",
      errors: [
        {
          field: "status",
          message: `Post status is unable to go from ${currentStatus} to ${status}`,
        },
      ],
    });
  }

  try {
    const updatedPost = await updatePostStatusDB(slug, userId, status);

    return res.status(200).json({
      success: true,
      message: "Post status has been updated",
      data: {
        status: updatedPost.status,
      },
    });
  } catch (error) {
    console.error("[POST]: updatePostStatus error", error);

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === PRISMA_ERROR_CODES.RECORD_NOT_FOUND
    ) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
        errors: [],
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update post status",
      errors: [],
    });
  }
}

async function deletePost(req, res) {
  const { slug } = req.params;
  const { id: userId } = req.user;

  try {
    await deletePostDB(slug, userId);

    return res.status(200).json({
      success: true,
      message: "Post has been deleted successfully.",
    });
  } catch (error) {
    console.error(error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message || "Internal server error. Please try again later.",
      errors: [{ field: "general", message: "Failed to delete post" }],
    });
  }
}

async function getPosts(req, res) {
  const limit = 10;
  const cursor = req.query.cursor;

  try {
    const response = await getPostsDB(limit, cursor);

    return res.json({ success: true, data: { ...response } });
  } catch (error) {
    if (error instanceof AppError) {
      let message;

      if (error.errorCode === POST_ERROR_CODES.POST_RETRIEVAL_FAILED) {
        message = "Failed to retrieve posts. Please try again.";
      } else {
        message = "Something went wrong. Please try again.";
      }

      return res.status(error.statusCode).json({
        success: false,
        message,
        errors: [],
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error. Please try again.",
      errors: [],
    });
  }
}

async function updatePost(req, res) {
  const { slug } = req.params;
  const { id: userId } = req.user;
  const post = req.post;

  if (!post) {
    console.error("[POST]: Could not find post on the request object.");

    return res.status(500).json({
      success: false,
      errors: [],
      message: "Internal server error. Please try again later.",
    });
  }

  const { content, subtitle, title, status } = req.body;

  if (!isValidPostStatusTransition(post.status, status)) {
    return res.status(400).json({
      success: false,
      errors: [{ field: "status", message: "Invalid status transition" }],
      message: "Invalid status transition.",
    });
  }

  try {
    const updatedPost = await updatePostDB(
      content,
      userId,
      title,
      subtitle,
      slug,
      status
    );
    return res.status(200).json({
      success: true,
      data: updatedPost,
    });
  } catch (error) {
    let message,
      statusCode = 500;

    if (error instanceof Prisma.PrismaClientValidationError) {
      message = "Invalid post update status. Please try again.";
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      console.error("[PRISMA]: Failed to update post:", error);

      if (error.code === PRISMA_ERROR_CODES.RECORD_NOT_FOUND) {
        message = "Post not found. Please try again";
      } else {
        message = "Something went wrong. Please try again.";
      }
    }

    if (error instanceof AppError) {
      statusCode = error.statusCode;
      if (error.errorCode === POST_ERROR_CODES.POST_UPDATE_FAILED) {
        message = "Failed to update post. Please try again.";
      } else if (error.errorCode === POST_ERROR_CODES.POST_NOT_FOUND) {
        message = "Post not found. Please try again later.";
      } else {
        message = "Something went wrong. Please try again.";
      }
    }

    return res.status(statusCode).json({
      success: false,
      message: message || "Internal server error. Please try again later.",
      errors: [
        { field: "general", message: message || "Internal server error." },
      ],
    });
  }
}

async function createPost(req, res) {
  const userId = req.user.id;

  const { content, title, subtitle, status } = req.body;
  const slug = generateHashedSlug(title);

  if (status !== PostStatus.DRAFT && status !== PostStatus.PUBLISHED) {
    return res.status(400).json({
      success: false,
      message: "Invalid post creation status",
      errors: [
        { field: "status", message: "Invalid status. Please try again" },
      ],
    });
  }

  try {
    const post = await createPostDB(
      content,
      userId,
      title,
      subtitle,
      slug,
      status
    );
    return res.status(200).json({
      success: true,
      data: post,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientValidationError) {
      return res.status(400).json({
        success: false,
        errors: [
          {
            field: "general",
            message: "Invalid post creation status received.",
          },
        ],
        message: "Failed to create post due to invalid post status",
      });
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
        return res.status(409).json({
          success: false,
          errors: [
            {
              field: "general",
              message:
                "A post with this title already exists. Please use a different title.",
            },
          ],
        });
      }
    }

    if (error instanceof AppError) {
      let errors = [];
      if (error.errorCode === POST_ERROR_CODES.POST_CREATION_FAILED) {
        errors.push({
          field: "general",
          message: "Failed to create post. Please try again.",
        });
      } else {
        errors.push({
          field: "general",
          message: "Something went wrong. Please try again later.",
        });
      }
      return res.status(error.statusCode).json({
        success: false,
        errors,
      });
    }

    return res.status(500).json({
      success: false,
      errors: [{ field: "general", message: "Internal server error." }],
    });
  }
}

function getOwnPost(req, res) {
  const post = req.post;

  if (!post) {
    console.error("[POST]: Could not find post on the request object.");

    return res.status(500).json({
      success: false,
      errors: [],
      message: "Internal server error. Please try again later.",
    });
  }

  return res.status(200).json({
    success: true,
    data: post,
  });
}

async function viewPost(req, res) {
  const slug = req.params.slug;
  const authorId = req?.user?.id;

  try {
    const post = await getPostForView(slug, authorId);
    return res.status(200).json({ success: true, data: post });
  } catch (error) {
    if (error instanceof AppError) {
      const errMsg =
        error.errorCode === POST_ERROR_CODES.POST_NOT_FOUND
          ? "Post not found. Please try again."
          : "Something went wrong. Please try again later.";

      return res.status(error.statusCode).json({
        success: false,
        message: errMsg,
        errors: [],
      });
    }

    return res.status(500).json({
      success: false,
      errors: [],
      message: "Internal server error. Please try again later.",
    });
  }
}

export {
  createPost,
  viewPost,
  getPosts,
  getOwnPost,
  updatePost,
  deletePost,
  updatePostStatus,
};
