/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import assert from 'assert';
import * as platform from '../../../../../base/common/platform.js';
import * as path from '../../../../../base/common/path.js';
import { URI } from '../../../../../base/common/uri.js';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { IFileQuery, IFolderQuery, QueryType } from '../../common/search.js';
import { fixDriveC, getAbsoluteGlob, getRgArgs } from '../../node/ripgrepFileSearch.js';

suite('RipgrepFileSearch - etc', () => {
	ensureNoDisposablesAreLeakedInTestSuite();
	function testGetAbsGlob(params: string[]): void {
		const [folder, glob, expectedResult] = params;
		assert.strictEqual(fixDriveC(getAbsoluteGlob(folder, glob)), expectedResult, JSON.stringify(params));
	}

	(!platform.isWindows ? test.skip : test)('getAbsoluteGlob_win', () => {
		[
			['C:/foo/bar', 'glob/**', '/foo\\bar\\glob\\**'],
			['c:/', 'glob/**', '/glob\\**'],
			['C:\\foo\\bar', 'glob\\**', '/foo\\bar\\glob\\**'],
			['c:\\foo\\bar', 'glob\\**', '/foo\\bar\\glob\\**'],
			['c:\\', 'glob\\**', '/glob\\**'],
			['\\\\localhost\\c$\\foo\\bar', 'glob/**', '\\\\localhost\\c$\\foo\\bar\\glob\\**'],

			// absolute paths are not resolved further
			['c:/foo/bar', '/path/something', '/path/something'],
			['c:/foo/bar', 'c:\\project\\folder', '/project\\folder']
		].forEach(testGetAbsGlob);
	});

	(platform.isWindows ? test.skip : test)('getAbsoluteGlob_posix', () => {
		[
			['/foo/bar', 'glob/**', '/foo/bar/glob/**'],
			['/', 'glob/**', '/glob/**'],

			// absolute paths are not resolved further
			['/', '/project/folder', '/project/folder'],
		].forEach(testGetAbsGlob);
	});

	test('getRgArgs adds additional positional paths from russellExtraFileResources', () => {
		const folder = URI.file(platform.isWindows ? 'C:\\workspace' : '/workspace');
		const folderQuery: IFolderQuery = { folder };
		const config: IFileQuery = {
			type: QueryType.File,
			folderQueries: [folderQuery],
			russellExtraFileResources: [
				URI.file(path.join(folder.fsPath, 'a.txt')),
				URI.file(path.join(folder.fsPath, 'nested', 'b.txt')),
				URI.file(platform.isWindows ? 'C:\\other\\c.txt' : '/other/c.txt'),
			]
		};

		const args = getRgArgs(config, folderQuery).args;
		assert.ok(args.includes('--'));
		assert.ok(args.includes('.'));
		assert.ok(args.includes(path.relative(folder.fsPath, path.join(folder.fsPath, 'a.txt'))));
		assert.ok(args.includes(path.relative(folder.fsPath, path.join(folder.fsPath, 'nested', 'b.txt'))));
		assert.ok(!args.includes(path.relative(folder.fsPath, platform.isWindows ? 'C:\\other\\c.txt' : '/other/c.txt')));
	});
});
