import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { inspectionInspectorMiddleware } from '../../middlewares/inspection-inspector.middleware';
import { inspectionUpload } from '../../config/multer.config';
import InspectionController from './inspection.controller';
import InspectionElementRecordController from './inspection-element-record.controller';

const router = Router();

router.use(authMiddleware);

router.get('/form-data', InspectionController.getFormData);
router.get('/form-data/inspectors', InspectionController.getFormDataInspectors);

const inspector = inspectionInspectorMiddleware;

router.get('/:inspectionId/checklist', inspector, InspectionElementRecordController.getChecklist);
router.get('/:inspectionId/progress', inspector, InspectionElementRecordController.getProgress);
router.post('/:inspectionId/report/submit', inspector, InspectionElementRecordController.submitReport);
router.get('/:inspectionId/spaces/:spaceId/elements', inspector, InspectionElementRecordController.getSpaceElements);
router.patch('/:inspectionId/elements/:elementId', inspector, InspectionElementRecordController.updateInspectionElement);
router.get('/:inspectionId/elements/:elementId/photos', inspector, InspectionElementRecordController.getPhotos);
router.post(
    '/:inspectionId/elements/:elementId/photos',
    inspector,
    inspectionUpload.array('photos', 10),
    InspectionElementRecordController.uploadPhotos
);
router.post(
    '/photos/:photoId/self-comment',  
    InspectionElementRecordController.addCommentToSpecificPhoto
);
router.delete(
    '/:inspectionId/elements/:elementId/photos/:photoId',
    inspector,
    InspectionElementRecordController.deletePhoto
);

router.get(
    '/:inspectionId/set-status-ongoing',
    inspector,
    InspectionElementRecordController.setStatusOngoing
);

router.post('/:id/comments', InspectionController.addInspectionComment);
router.get('/:id/comments', InspectionController.getInspectionComments);

router.post('/', InspectionController.createInspection);
router.get('/', InspectionController.getAllInspections);
router.get('/property/:propertyId', InspectionController.getInspectionsByProperty);
router.get('/:id', InspectionController.getInspectionById);
router.put('/:id', InspectionController.updateInspection);
router.delete('/:id', InspectionController.deleteInspection);

router.patch('/:id/cancel', InspectionController.cancelInspection);
router.patch('/:id/complete', InspectionController.completeInspection);

export default router;