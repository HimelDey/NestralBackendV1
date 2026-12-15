import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import Inspection from "../modules/inspections/inspection.model";
import Property from "../modules/properties/property.model";

// Allows only the inspector of :inspectionId. Exposes the inspection and the
// property owner id (the owner of the layout data) to downstream handlers.
export const inspectionInspectorMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = (req as any).user?.id;
  if (!userId) {
    return res
      .status(401)
      .json({ success: false, message: "User not authenticated" });
  }

  const rawId = req.params.inspectionId;
  const inspectionId = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!mongoose.isValidObjectId(inspectionId)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid inspection id" });
  }

  try {
    const inspection = await Inspection.findById(inspectionId);
    if (!inspection) {
      return res
        .status(404)
        .json({ success: false, message: "Inspection not found" });
    }

    if (String(inspection.inspectorId) !== String(userId)) {
      return res.status(403).json({
        success: false,
        message: "You are not the inspector of this inspection",
      });
    }

    const property = await Property.findById(inspection.propertyId).select(
      "ownerId",
    );
    if (!property) {
      return res
        .status(404)
        .json({ success: false, message: "Property not found" });
    }

    (req as any).inspection = inspection;
    (req as any).propertyOwnerId = String(property.ownerId);
    return next();
  } catch (error) {
    return next(error);
  }
};
