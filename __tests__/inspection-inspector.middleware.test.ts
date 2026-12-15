import { inspectionInspectorMiddleware } from '../src/middlewares/inspection-inspector.middleware';
import Inspection from '../src/modules/inspections/inspection.model';
import Property from '../src/modules/properties/property.model';

jest.mock('../src/modules/inspections/inspection.model');
jest.mock('../src/modules/properties/property.model');

const VALID_ID = '507f1f77bcf86cd799439011';

const run = async (userId: string | undefined, inspectionId = VALID_ID) => {
  const req: any = { user: userId ? { id: userId } : undefined, params: { inspectionId } };
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  const next = jest.fn();
  await inspectionInspectorMiddleware(req, res, next);
  return { req, res, next };
};

describe('inspectionInspectorMiddleware', () => {
  it('returns 404 when the inspection does not exist', async () => {
    (Inspection.findById as jest.Mock).mockResolvedValue(null);
    const { res, next } = await run('inspector1');
    expect(res.status).toHaveBeenCalledWith(404);
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 403 when the user is not the inspector', async () => {
    (Inspection.findById as jest.Mock).mockResolvedValue({ inspectorId: 'other', propertyId: 'p1' });
    const { res, next } = await run('inspector1');
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('passes and exposes the property owner when the user is the inspector', async () => {
    const inspection = { inspectorId: 'inspector1', propertyId: 'p1' };
    (Inspection.findById as jest.Mock).mockResolvedValue(inspection);
    (Property.findById as jest.Mock).mockReturnValue({
      select: jest.fn().mockResolvedValue({ ownerId: 'owner9' }),
    });
    const { req, next } = await run('inspector1');
    expect(next).toHaveBeenCalledWith();
    expect(req.propertyOwnerId).toBe('owner9');
    expect(req.inspection).toBe(inspection);
  });
});
