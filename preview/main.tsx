// Starts the sample-data server, then the real, unchanged website code in /src.
import { installFakeServer } from './fakeServer';
import { installPreviewBar } from './previewBar';

installFakeServer();
installPreviewBar();
void import('../src/main');
