
const config = {
    endpoint: 'http://srv1107128.hstgr.cloud/v1',
    projectId: '690af549003ce1ecac70',
    databaseId: '693495690036682201fb',
    apiKey: 'standard_f4d96e67747df82c508d0df02ad1207261908bbba2fdb3cf51d3e5a2baca890623275f930ef3b19144066a38a35d2379bb29373a29fe6f16fb9f7e213fa0169ebec496d1c11aa63925186b9c90de0652481c1dc61f1f787a6613dedbf37b677a65be586b789cb98010e9c7eb6b96e6b158bdbc79a4237034175b8d6428cf9598'
};

async function purgeDatabase() {
    console.log(`[Purge] Connecting to ${config.endpoint}...`);
    console.log(`[Purge] Target Database: ${config.databaseId}`);

    const headers = {
        'X-Appwrite-Project': config.projectId,
        'X-Appwrite-Key': config.apiKey,
        'Content-Type': 'application/json'
    };

    // 1. List Collections
    const listUrl = `${config.endpoint}/databases/${config.databaseId}/collections`;
    try {
        const response = await fetch(listUrl, { headers });
        if (!response.ok) {
            throw new Error(`Failed to list collections: ${response.status} ${response.statusText} - ${await response.text()}`);
        }

        const data = await response.json();
        const collections = data.collections || [];

        console.log(`[Purge] Found ${collections.length} collections.`);

        if (collections.length === 0) {
            console.log('[Purge] Database is already empty.');
            return;
        }

        // 2. Delete Each Collection
        for (const col of collections) {
            console.log(`[Purge] Deleting collection '${col.name}' (${col.$id})...`);
            const deleteUrl = `${config.endpoint}/databases/${config.databaseId}/collections/${col.$id}`;

            const delRes = await fetch(deleteUrl, {
                method: 'DELETE',
                headers
            });

            if (delRes.ok) {
                console.log(`[Purge] ✅ Deleted '${col.name}'`);
            } else {
                console.error(`[Purge] ❌ Failed to delete '${col.name}': ${delRes.status} - ${await delRes.text()}`);
            }

            // Short pause to be nice to the server
            await new Promise(r => setTimeout(r, 200));
        }

        console.log('[Purge] Cleanup complete.');

    } catch (error) {
        console.error('[Purge] Fatal Error:', error);
    }
}

purgeDatabase();
