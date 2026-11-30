import { Router } from "express";
import {
  createPost,
  getPosts,
  getOwnPost,
  updatePost,
  viewPost,
  deletePost,
  updatePostStatus,
} from "../controller/post.controller.js";
import {
  postStatusValidationRules,
  postValidationRules,
} from "../validator/post.validator.js";
import { handleValidationError } from "../validator/validationHandler.js";
import { jwtStrategyAuth, optionalJwtAuth } from "../middleware/authGuards.js";
import { postReadGuard, postMutationGuard } from "../middleware/postGuards.js";

const postRouter = Router();

postRouter.get("/", getPosts);
postRouter.get("/:slug/manage", jwtStrategyAuth, postReadGuard, getOwnPost);
postRouter.patch(
  "/:slug/status",
  jwtStrategyAuth,
  postStatusValidationRules,
  handleValidationError,
  postMutationGuard,
  updatePostStatus
);
postRouter.get("/:slug/edit", jwtStrategyAuth, postReadGuard, getOwnPost);
postRouter.patch(
  "/:slug",
  jwtStrategyAuth,
  postMutationGuard,
  postValidationRules,
  handleValidationError,
  updatePost
);
postRouter.delete("/:slug", jwtStrategyAuth, postMutationGuard, deletePost);
postRouter.get("/:slug", optionalJwtAuth, viewPost);
postRouter.post(
  "/",
  jwtStrategyAuth,
  postValidationRules,
  handleValidationError,
  createPost
);

export { postRouter };
