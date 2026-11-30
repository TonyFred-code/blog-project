import {
  POST_ERROR_CODES,
  PRISMA_ERROR_CODES,
} from "../constants/errorCodes.js";
import { PostStatus, Prisma } from "../generated/prisma/index.js";
import { AppError } from "../lib/errorUtils.js";
import prisma from "./prisma.js";

async function updatePostStatus(slug, authorId, nextStatus) {
  try {
    const post = await prisma.post.update({
      where: {
        slug,
        authorId,
      },
      data: {
        status: nextStatus,
      },
      select: {
        status: true,
      },
    });

    return post;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError ||
      error instanceof Prisma.PrismaClientValidationError
    )
      throw error;

    console.error(error);
    throw new AppError(
      "Failed to transition post status",
      500,
      POST_ERROR_CODES.POST_STATUS_TRANSITION_FAILED
    );
  }
}

async function getPosts(limit, cursor) {
  try {
    const posts = await prisma.post.findMany({
      where: {
        status: PostStatus.PUBLISHED,
      },
      take: limit + 1,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { slug: cursor } : undefined,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        title: true,
        subtitle: true,
        slug: true,
        createdAt: true,
      },
    });

    let nextCursor = null;
    if (posts.length > limit) {
      posts.pop();
      nextCursor = posts[posts.length - 1].slug;
    }

    return { posts, nextCursor };
  } catch (error) {
    console.error(error);
    const err = new AppError(
      "Failed to fetch posts",
      500,
      POST_ERROR_CODES.POST_RETRIEVAL_FAILED
    );

    throw err;
  }
}

async function createPost(
  content,
  authorId,
  title,
  subtitle,
  slug,
  status = PostStatus.PUBLISHED
) {
  try {
    const post = await prisma.post.create({
      data: {
        content,
        authorId,
        title,
        subtitle,
        slug,
        status,
      },
    });

    return post;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError ||
      error instanceof Prisma.PrismaClientValidationError
    )
      throw error;

    console.error(error);
    const err = new AppError(
      "Failed to create post",
      500,
      POST_ERROR_CODES.POST_CREATION_FAILED
    );

    throw err;
  }
}

async function updatePost(content, authorId, title, subtitle, slug, status) {
  try {
    const updatedPost = await prisma.post.update({
      where: { slug, authorId },
      data: {
        content,
        title,
        subtitle,
        status,
      },
    });

    return updatedPost;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError ||
      error instanceof Prisma.PrismaClientValidationError
    )
      throw error;

    console.error(error);
    throw new AppError(
      "Failed to update post",
      500,
      POST_ERROR_CODES.POST_UPDATE_FAILED
    );
  }
}

async function getOwnPostBySlug(slug, authorId) {
  try {
    const post = await prisma.post.findUnique({ where: { slug } });

    if (!post) {
      throw new AppError(
        "Post not found",
        404,
        POST_ERROR_CODES.POST_NOT_FOUND
      );
    }

    if (post.authorId !== authorId) {
      throw new AppError("Unauthorized", 403, POST_ERROR_CODES.UNAUTHORIZED);
    }

    return post;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("[DB]: getOwnPostBySlug error", error);
    throw new AppError(
      "Failed to retrieve post",
      500,
      POST_ERROR_CODES.POST_RETRIEVAL_FAILED
    );
  }
}

async function getPostForView(slug, authorId) {
  try {
    const post = await prisma.post.findUnique({ where: { slug } });

    if (!post) {
      throw new AppError(
        "Post not found",
        404,
        POST_ERROR_CODES.POST_NOT_FOUND
      );
    }

    // Published posts are visible to everyone
    if (post.status === PostStatus.PUBLISHED) {
      return post;
    }

    // Draft/Unpublished: only the author may view them
    if (authorId && post.authorId === authorId) {
      return post;
    }

    // Don't reveal existence of non-public posts to non-authors
    throw new AppError("Post not found", 404, POST_ERROR_CODES.POST_NOT_FOUND);
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("[DB]: getPostForView error", error);
    throw new AppError(
      "Failed to retrieve post",
      500,
      POST_ERROR_CODES.POST_RETRIEVAL_FAILED
    );
  }
}

async function deletePost(slug, authorId) {
  try {
    await prisma.post.delete({
      where: { slug, authorId },
    });

    return true;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === PRISMA_ERROR_CODES.RECORD_NOT_FOUND
    ) {
      return true;
    }

    console.error(error);

    throw new AppError(
      "Failed to delete post.",
      500,
      POST_ERROR_CODES.POST_DELETE_FAILED
    );
  }
}

export {
  createPost,
  getPosts,
  updatePost,
  deletePost,
  updatePostStatus,
  getOwnPostBySlug,
  getPostForView,
};
