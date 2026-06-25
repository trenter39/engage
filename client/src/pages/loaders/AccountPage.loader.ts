import api from '../../api/axios';

import { type Workspace } from '../../types/domain';

export type AccountLoaderData = {
    workspaces: Workspace[];
};

export const accountLoader = async (): Promise<AccountLoaderData> => {
    try {
        const response = await api.get('/workspaces');
        return { workspaces: response.data ?? [] };
    } catch {
        return { workspaces: [] };
    }
};
