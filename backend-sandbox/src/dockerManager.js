import Docker from 'dockerode';
import fs from 'fs';
import path from 'path';
import { PassThrough } from 'stream';

const docker = new Docker();
const IMAGE_NAME = 'cpp-sandbox';

/**
 * Runs C++ code in a secure Docker container.
 * @param {string} code - The C++ source code.
 * @param {boolean} checkMemory - Whether to run with Valgrind.
 * @returns {Promise<string>} - The execution output.
 */
export async function runCppCode(code, checkMemory = false) {
    // Create a stream for the output
    const outputStream = new PassThrough();
    let outputData = '';
    outputStream.on('data', (chunk) => outputData += chunk.toString());

    try {
        // Read instrumentation headers
        const headerContentVector = fs.readFileSync(path.resolve('src/viz_vector.hpp'), 'utf-8');
        const encodedVector = Buffer.from(headerContentVector).toString('base64');

        const headerContentList = fs.readFileSync(path.resolve('src/viz_list.hpp'), 'utf-8');
        const encodedList = Buffer.from(headerContentList).toString('base64');

        const headerContentTree = fs.readFileSync(path.resolve('src/viz_tree.hpp'), 'utf-8');
        const encodedTree = Buffer.from(headerContentTree).toString('base64');

        const headerContentSmartPtr = fs.readFileSync(path.resolve('src/viz_smart_ptr.hpp'), 'utf-8');
        const encodedSmartPtr = Buffer.from(headerContentSmartPtr).toString('base64');

        const headerContentHashMap = fs.readFileSync(path.resolve('src/viz_hashmap.hpp'), 'utf-8');
        const encodedHashMap = Buffer.from(headerContentHashMap).toString('base64');

        const headerContentLayout = fs.readFileSync(path.resolve('src/viz_layout.hpp'), 'utf-8');
        const encodedLayout = Buffer.from(headerContentLayout).toString('base64');

        // 1. Create container
        const base64Code = Buffer.from(code).toString('base64');

        // Construct Command
        let runCmd = './main';
        if (checkMemory) {
            runCmd = 'valgrind --leak-check=full --show-leak-kinds=all --track-origins=yes ./main';
        }

        const command = [
            'bash',
            '-c',
            `echo "${encodedVector}" | base64 -d > viz_vector.hpp && echo "${encodedList}" | base64 -d > viz_list.hpp && echo "${encodedTree}" | base64 -d > viz_tree.hpp && echo "${encodedSmartPtr}" | base64 -d > viz_smart_ptr.hpp && echo "${encodedHashMap}" | base64 -d > viz_hashmap.hpp && echo "${encodedLayout}" | base64 -d > viz_layout.hpp && echo "${base64Code}" | base64 -d > main.cpp && g++ -std=c++20 main.cpp -o main && ${runCmd}`
        ];

        const container = await docker.createContainer({
            Image: IMAGE_NAME,
            Cmd: command,
            Tty: true,
            HostConfig: {
                AutoRemove: true,
                Memory: 256 * 1024 * 1024,
                NanoCpus: 1000000000,
                NetworkMode: 'none'
            }
        });

        // 2. Start and attach
        const stream = await container.attach({ stream: true, stdout: true, stderr: true });
        stream.pipe(outputStream);

        await container.start();
        await container.wait();

        return outputData;
    } catch (error) {
        console.error('Docker Error:', error);
        return `Error: ${error.message}`;
    }
}
