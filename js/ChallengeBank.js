// DSA Challenge Bank for 7 Skill Paths
// Multi-language support: JavaScript, Python, C, C++, and Java.
// Code execution environment expects the answer in variable `result`.

const CHALLENGES = {
    arrays: [
        {
            title: 'Power Cell Scanner',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">ARRAYS — MAXIMUM ELEMENT</div>
                <p style="color:#ccc;">An array of power cell charge readings is provided.<br>
                Find the <strong>highest</strong> reading and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let readings = [12, 45, 7, 89, 33, 21];\nlet result = 0;\n\n// TODO: find the maximum value in readings\n`,
                python: `readings = [12, 45, 7, 89, 33, 21]\nresult = 0\n\n# TODO: find the maximum value in readings\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int readings[] = {12, 45, 7, 89, 33, 21};\n    int n = 6;\n    int result = 0;\n    \n    // TODO: find the maximum value in readings\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> readings = {12, 45, 7, 89, 33, 21};\n    int result = 0;\n    \n    // TODO: find the maximum value in readings\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] readings = {12, 45, 7, 89, 33, 21};\n        int result = 0;\n        \n        // TODO: find the maximum value in readings\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 89,
            successMessage: 'SCAN COMPLETE — MAXIMUM POWER LOCATED',
            failMessage: 'SCAN FAILED — result does not match the highest reading (89).'
        },
        {
            title: 'Overload Filter',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">ARRAYS — OVERLOAD FILTER</div>
                <p style="color:#ccc;">Sum every reading <strong>greater than 50</strong> in the array and store the total in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let readings = [5, 42, 17, 88, 3, 91, 60];\nlet result = 0;\n\n// TODO: sum all values greater than 50\n`,
                python: `readings = [5, 42, 17, 88, 3, 91, 60]\nresult = 0\n\n# TODO: sum all values greater than 50\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int readings[] = {5, 42, 17, 88, 3, 91, 60};\n    int n = 7;\n    int result = 0;\n    \n    // TODO: sum all values greater than 50\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> readings = {5, 42, 17, 88, 3, 91, 60};\n    int result = 0;\n    \n    // TODO: sum all values greater than 50\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] readings = {5, 42, 17, 88, 3, 91, 60};\n        int result = 0;\n        \n        // TODO: sum all values greater than 50\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 239,
            successMessage: 'FILTER COMPLETE — OVERLOAD SOURCES IDENTIFIED',
            failMessage: 'FILTER FAILED — total does not match sum of overloaded cells (239).'
        },
        {
            title: 'Runner-Up Cell',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">ARRAYS — SECOND LARGEST</div>
                <p style="color:#ccc;">Find the <strong>second largest</strong> charge reading (strictly smaller than the maximum) and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let readings = [14, 62, 38, 91, 77, 5];\nlet result = 0;\n\n// TODO: find the second largest value in readings\n`,
                python: `readings = [14, 62, 38, 91, 77, 5]\nresult = 0\n\n# TODO: find the second largest value in readings\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int readings[] = {14, 62, 38, 91, 77, 5};\n    int n = 6;\n    int result = 0;\n    \n    // TODO: find the second largest value in readings\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> readings = {14, 62, 38, 91, 77, 5};\n    int result = 0;\n    \n    // TODO: find the second largest value in readings\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] readings = {14, 62, 38, 91, 77, 5};\n        int result = 0;\n        \n        // TODO: find the second largest value in readings\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 77,
            successMessage: 'RUNNER-UP LOCATED — BACKUP CELL ONLINE',
            failMessage: 'SCAN FAILED — the second largest reading is 77.'
        },
        {
            title: 'Twin Sum Pairs',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">ARRAYS — PAIR SUM COUNT</div>
                <p style="color:#ccc;">Count how many <strong>pairs of positions (i &lt; j)</strong> have readings that add up to exactly <strong>10</strong>. Store the count in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let readings = [1, 9, 3, 7, 5, 5, 2, 8, 4, 6];\nlet result = 0;\n\n// TODO: count pairs i < j where readings[i] + readings[j] == 10\n`,
                python: `readings = [1, 9, 3, 7, 5, 5, 2, 8, 4, 6]\nresult = 0\n\n# TODO: count pairs i < j where readings[i] + readings[j] == 10\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int readings[] = {1, 9, 3, 7, 5, 5, 2, 8, 4, 6};\n    int n = 10;\n    int result = 0;\n    \n    // TODO: count pairs i < j where readings[i] + readings[j] == 10\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> readings = {1, 9, 3, 7, 5, 5, 2, 8, 4, 6};\n    int result = 0;\n    \n    // TODO: count pairs i < j where readings[i] + readings[j] == 10\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] readings = {1, 9, 3, 7, 5, 5, 2, 8, 4, 6};\n        int result = 0;\n        \n        // TODO: count pairs i < j where readings[i] + readings[j] == 10\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 5,
            successMessage: 'PAIRS MATCHED — CIRCUIT BALANCED',
            failMessage: 'PAIRING FAILED — exactly 5 pairs add up to 10.'
        },
        {
            title: 'Peak Surge Window',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">ARRAYS — MAXIMUM SUBARRAY</div>
                <p style="color:#ccc;">Readings can be negative (power drain). Find the largest possible sum of a <strong>contiguous run</strong> of readings and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let readings = [-2, 1, -3, 4, -1, 2, 1, -5, 4];\nlet result = 0;\n\n// TODO: find the maximum contiguous subarray sum (Kadane's algorithm)\n`,
                python: `readings = [-2, 1, -3, 4, -1, 2, 1, -5, 4]\nresult = 0\n\n# TODO: find the maximum contiguous subarray sum (Kadane's algorithm)\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int readings[] = {-2, 1, -3, 4, -1, 2, 1, -5, 4};\n    int n = 9;\n    int result = 0;\n    \n    // TODO: find the maximum contiguous subarray sum (Kadane's algorithm)\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> readings = {-2, 1, -3, 4, -1, 2, 1, -5, 4};\n    int result = 0;\n    \n    // TODO: find the maximum contiguous subarray sum (Kadane's algorithm)\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] readings = {-2, 1, -3, 4, -1, 2, 1, -5, 4};\n        int result = 0;\n        \n        // TODO: find the maximum contiguous subarray sum (Kadane's algorithm)\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 6,
            successMessage: 'SURGE WINDOW ISOLATED — PEAK OUTPUT FOUND',
            failMessage: 'SURGE FAILED — the best contiguous sum is 6.'
        },
        {
            title: 'Coolant Reservoir',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">ARRAYS — TRAPPING WATER</div>
                <p style="color:#ccc;">Each value is the height of a wall. After it rains, water is trapped between walls. Compute the <strong>total units of trapped water</strong> and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let heights = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1];\nlet result = 0;\n\n// TODO: compute total trapped water between the walls\n`,
                python: `heights = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]\nresult = 0\n\n# TODO: compute total trapped water between the walls\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int heights[] = {0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1};\n    int n = 12;\n    int result = 0;\n    \n    // TODO: compute total trapped water between the walls\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> heights = {0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1};\n    int result = 0;\n    \n    // TODO: compute total trapped water between the walls\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] heights = {0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1};\n        int result = 0;\n        \n        // TODO: compute total trapped water between the walls\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 6,
            successMessage: 'RESERVOIR MEASURED — COOLANT SECURED',
            failMessage: 'MEASUREMENT FAILED — 6 units of coolant are trapped.'
        }
    ],
    strings: [
        {
            title: 'Signal Decode',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">STRINGS — SIGNAL DECODE</div>
                <p style="color:#ccc;">Count how many times the letter <strong>'E'</strong> appears in the intercepted signal and store the count in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let signal = "SYSTEM BREACH DETECTED";\nlet result = 0;\n\n// TODO: count occurrences of 'E' in signal\n`,
                python: `signal = "SYSTEM BREACH DETECTED"\nresult = 0\n\n# TODO: count occurrences of 'E' in signal\n`,
                c: `#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char signal[] = "SYSTEM BREACH DETECTED";\n    int result = 0;\n    \n    // TODO: count occurrences of 'E' in signal\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string signal = "SYSTEM BREACH DETECTED";\n    int result = 0;\n    \n    // TODO: count occurrences of 'E' in signal\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        String signal = "SYSTEM BREACH DETECTED";\n        int result = 0;\n        \n        // TODO: count occurrences of 'E' in signal\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 5,
            successMessage: 'SIGNAL DECODED — PATTERN CONFIRMED',
            failMessage: 'DECODE FAILED — count does not match occurrences of \'E\' (5).'
        },
        {
            title: 'Longest Transmission',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">STRINGS — LONGEST TRANSMISSION</div>
                <p style="color:#ccc;">Find the length of the <strong>longest word</strong> in the transmission and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let sentence = "GHOST PROTOCOL ACTIVE NOW";\nlet words = sentence.split(" ");\nlet result = 0;\n\n// TODO: find the length of the longest word\n`,
                python: `sentence = "GHOST PROTOCOL ACTIVE NOW"\nwords = sentence.split(" ")\nresult = 0\n\n# TODO: find the length of the longest word\n`,
                c: `#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char sentence[] = "GHOST PROTOCOL ACTIVE NOW";\n    int result = 0;\n    \n    // TODO: find length of longest word\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string sentence = "GHOST PROTOCOL ACTIVE NOW";\n    int result = 0;\n    \n    // TODO: find length of longest word\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        String sentence = "GHOST PROTOCOL ACTIVE NOW";\n        int result = 0;\n        \n        // TODO: find length of longest word\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 8,
            successMessage: 'TRANSMISSION PARSED — KEY TERM ISOLATED',
            failMessage: 'PARSE FAILED — length does not match the longest word (8).'
        },
        {
            title: 'Mirror Code',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">STRINGS — PALINDROME CHECK</div>
                <p style="color:#ccc;">A palindrome reads the same forwards and backwards. Store <code>true</code> in <code>result</code> if the access phrase is a palindrome, otherwise <code>false</code>.</p>
            `,
            templates: {
                javascript: `let phrase = "redivider";\nlet result = false;\n\n// TODO: check whether phrase is a palindrome\n`,
                python: `phrase = "redivider"\nresult = False\n\n# TODO: check whether phrase is a palindrome\n`,
                c: `#include <stdio.h>\n#include <string.h>\n#include <stdbool.h>\n\nint main() {\n    char phrase[] = "redivider";\n    bool result = false;\n    \n    // TODO: check whether phrase is a palindrome\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string phrase = "redivider";\n    bool result = false;\n    \n    // TODO: check whether phrase is a palindrome\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        String phrase = "redivider";\n        boolean result = false;\n        \n        // TODO: check whether phrase is a palindrome\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Boolean(result) === true,
            successMessage: 'MIRROR CODE CONFIRMED — PHRASE ACCEPTED',
            failMessage: 'CHECK FAILED — "redivider" is a palindrome (true).'
        },
        {
            title: 'Lone Signal',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">STRINGS — FIRST UNIQUE CHARACTER</div>
                <p style="color:#ccc;">Find the <strong>index of the first character that appears only once</strong> in the transmission and store it in <code>result</code> (first index is 0).</p>
            `,
            templates: {
                javascript: `let signal = "loveleetcode";\nlet result = 0;\n\n// TODO: find the index of the first non-repeating character\n`,
                python: `signal = "loveleetcode"\nresult = 0\n\n# TODO: find the index of the first non-repeating character\n`,
                c: `#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char signal[] = "loveleetcode";\n    int result = 0;\n    \n    // TODO: find the index of the first non-repeating character\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string signal = "loveleetcode";\n    int result = 0;\n    \n    // TODO: find the index of the first non-repeating character\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        String signal = "loveleetcode";\n        int result = 0;\n        \n        // TODO: find the index of the first non-repeating character\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 2,
            successMessage: 'LONE SIGNAL ISOLATED',
            failMessage: 'SEARCH FAILED — the first unique character sits at index 2.'
        },
        {
            title: 'Clean Channel',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">STRINGS — LONGEST UNIQUE SUBSTRING</div>
                <p style="color:#ccc;">Find the length of the <strong>longest substring with no repeated characters</strong> and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let stream = "abcbdeaf";\nlet result = 0;\n\n// TODO: find the longest substring without repeating characters\n`,
                python: `stream = "abcbdeaf"\nresult = 0\n\n# TODO: find the longest substring without repeating characters\n`,
                c: `#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char stream[] = "abcbdeaf";\n    int result = 0;\n    \n    // TODO: find the longest substring without repeating characters\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string stream = "abcbdeaf";\n    int result = 0;\n    \n    // TODO: find the longest substring without repeating characters\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        String stream = "abcbdeaf";\n        int result = 0;\n        \n        // TODO: find the longest substring without repeating characters\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 6,
            successMessage: 'CLEAN CHANNEL FOUND — STEALTH BAND OPEN',
            failMessage: 'SCAN FAILED — the longest repeat-free run has length 6.'
        },
        {
            title: 'Deep Echo',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">STRINGS — LONGEST PALINDROMIC SUBSTRING</div>
                <p style="color:#ccc;">Find the length of the <strong>longest palindromic substring</strong> hidden inside the signal and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let signal = "babadracecarxy";\nlet result = 0;\n\n// TODO: find the length of the longest palindromic substring\n`,
                python: `signal = "babadracecarxy"\nresult = 0\n\n# TODO: find the length of the longest palindromic substring\n`,
                c: `#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char signal[] = "babadracecarxy";\n    int result = 0;\n    \n    // TODO: find the length of the longest palindromic substring\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string signal = "babadracecarxy";\n    int result = 0;\n    \n    // TODO: find the length of the longest palindromic substring\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        String signal = "babadracecarxy";\n        int result = 0;\n        \n        // TODO: find the length of the longest palindromic substring\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 7,
            successMessage: 'DEEP ECHO TRACED — CLOAK STABILIZED',
            failMessage: 'TRACE FAILED — the longest palindrome ("racecar") has length 7.'
        }
    ],
    searching: [
        {
            title: 'Access Log Lookup',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">SEARCHING — BINARY LOOKUP</div>
                <p style="color:#ccc;">The sorted ID log below hides badge ID <strong>45</strong>.<br>
                Find its index and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let ids = [3, 8, 15, 22, 37, 45, 60, 78, 91];\nlet target = 45;\nlet result = -1;\n\n// TODO: search ids for target and store its index in result\n`,
                python: `ids = [3, 8, 15, 22, 37, 45, 60, 78, 91]\ntarget = 45\nresult = -1\n\n# TODO: search ids for target and store index in result\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int ids[] = {3, 8, 15, 22, 37, 45, 60, 78, 91};\n    int target = 45;\n    int result = -1;\n    \n    // TODO: search ids for target and store index in result\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> ids = {3, 8, 15, 22, 37, 45, 60, 78, 91};\n    int target = 45;\n    int result = -1;\n    \n    // TODO: search ids for target and store index in result\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] ids = {3, 8, 15, 22, 37, 45, 60, 78, 91};\n        int target = 45;\n        int result = -1;\n        \n        // TODO: search ids for target and store index in result\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 5,
            successMessage: 'RECORD FOUND — ACCESS INDEX CONFIRMED',
            failMessage: 'LOOKUP FAILED — index does not match target position (5).'
        },
        {
            title: 'Missing Record Check',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">SEARCHING — MISSING RECORD CHECK</div>
                <p style="color:#ccc;">Search for badge ID <strong>31</strong> in the sorted log. If not found, store <code>-1</code> in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let ids = [2, 5, 9, 14, 20, 28, 35, 42, 50, 63];\nlet target = 31;\nlet result = 0;\n\n// TODO: search ids for target; result should be -1 if absent\n`,
                python: `ids = [2, 5, 9, 14, 20, 28, 35, 42, 50, 63]\ntarget = 31\nresult = 0\n\n# TODO: search ids for target; result should be -1 if absent\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int ids[] = {2, 5, 9, 14, 20, 28, 35, 42, 50, 63};\n    int target = 31;\n    int result = 0;\n    \n    // TODO: search ids for target; result should be -1 if absent\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> ids = {2, 5, 9, 14, 20, 28, 35, 42, 50, 63};\n    int target = 31;\n    int result = 0;\n    \n    // TODO: search ids for target; result should be -1 if absent\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] ids = {2, 5, 9, 14, 20, 28, 35, 42, 50, 63};\n        int target = 31;\n        int result = 0;\n        \n        // TODO: search ids for target; result should be -1 if absent\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === -1,
            successMessage: 'CHECK COMPLETE — RECORD CONFIRMED ABSENT',
            failMessage: 'CHECK FAILED — expected result of -1.'
        },
        {
            title: 'Binary Vault Lookup',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">SEARCHING — BINARY SEARCH</div>
                <p style="color:#ccc;">The record IDs are <strong>sorted</strong>. Use binary search to find the index of <code>target</code> and store it in <code>result</code> (or -1 if missing).</p>
            `,
            templates: {
                javascript: `let ids = [3, 8, 15, 23, 42, 57, 64, 91];\nlet target = 57;\nlet result = 0;\n\n// TODO: binary search for target in ids\n`,
                python: `ids = [3, 8, 15, 23, 42, 57, 64, 91]\ntarget = 57\nresult = 0\n\n# TODO: binary search for target in ids\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int ids[] = {3, 8, 15, 23, 42, 57, 64, 91};\n    int n = 8;\n    int target = 57;\n    int result = 0;\n    \n    // TODO: binary search for target in ids\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> ids = {3, 8, 15, 23, 42, 57, 64, 91};\n    int target = 57;\n    int result = 0;\n    \n    // TODO: binary search for target in ids\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] ids = {3, 8, 15, 23, 42, 57, 64, 91};\n        int target = 57;\n        int result = 0;\n        \n        // TODO: binary search for target in ids\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 5,
            successMessage: 'VAULT RECORD LOCATED — SCANNER LOCKED ON',
            failMessage: 'LOOKUP FAILED — 57 sits at index 5.'
        },
        {
            title: 'First Duplicate Entry',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">SEARCHING — LOWER BOUND</div>
                <p style="color:#ccc;">The log is sorted and has repeated values. Find the <strong>first index</strong> where <code>target</code> appears and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let log = [1, 2, 2, 2, 5, 7, 7, 9];\nlet target = 7;\nlet result = 0;\n\n// TODO: find the first index of target in the sorted log\n`,
                python: `log = [1, 2, 2, 2, 5, 7, 7, 9]\ntarget = 7\nresult = 0\n\n# TODO: find the first index of target in the sorted log\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int log[] = {1, 2, 2, 2, 5, 7, 7, 9};\n    int n = 8;\n    int target = 7;\n    int result = 0;\n    \n    // TODO: find the first index of target in the sorted log\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> log = {1, 2, 2, 2, 5, 7, 7, 9};\n    int target = 7;\n    int result = 0;\n    \n    // TODO: find the first index of target in the sorted log\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] log = {1, 2, 2, 2, 5, 7, 7, 9};\n        int target = 7;\n        int result = 0;\n        \n        // TODO: find the first index of target in the sorted log\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 5,
            successMessage: 'FIRST ENTRY PINPOINTED',
            failMessage: 'LOOKUP FAILED — the first 7 appears at index 5.'
        },
        {
            title: 'Shifted Archive',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">SEARCHING — ROTATED ARRAY</div>
                <p style="color:#ccc;">A sorted archive was <strong>rotated</strong> at an unknown point. Find the index of <code>target</code> in it using a binary-search approach and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let archive = [15, 18, 22, 3, 7, 9, 12];\nlet target = 7;\nlet result = 0;\n\n// TODO: search the rotated sorted array for target\n`,
                python: `archive = [15, 18, 22, 3, 7, 9, 12]\ntarget = 7\nresult = 0\n\n# TODO: search the rotated sorted array for target\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int archive[] = {15, 18, 22, 3, 7, 9, 12};\n    int n = 7;\n    int target = 7;\n    int result = 0;\n    \n    // TODO: search the rotated sorted array for target\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> archive = {15, 18, 22, 3, 7, 9, 12};\n    int target = 7;\n    int result = 0;\n    \n    // TODO: search the rotated sorted array for target\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] archive = {15, 18, 22, 3, 7, 9, 12};\n        int target = 7;\n        int result = 0;\n        \n        // TODO: search the rotated sorted array for target\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 4,
            successMessage: 'SHIFTED ARCHIVE DECODED — SCANNER OVERCLOCKED',
            failMessage: 'SEARCH FAILED — 7 sits at index 4 in the rotated archive.'
        },
        {
            title: 'Signal Summit',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">SEARCHING — PEAK ELEMENT</div>
                <p style="color:#ccc;">The signal strengths rise to a single peak and then fall. Use binary search to find the <strong>index of the peak</strong> and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let signal = [1, 3, 8, 12, 9, 5, 2];\nlet result = 0;\n\n// TODO: find the index of the peak using binary search\n`,
                python: `signal = [1, 3, 8, 12, 9, 5, 2]\nresult = 0\n\n# TODO: find the index of the peak using binary search\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int signal[] = {1, 3, 8, 12, 9, 5, 2};\n    int n = 7;\n    int result = 0;\n    \n    // TODO: find the index of the peak using binary search\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> signal = {1, 3, 8, 12, 9, 5, 2};\n    int result = 0;\n    \n    // TODO: find the index of the peak using binary search\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] signal = {1, 3, 8, 12, 9, 5, 2};\n        int result = 0;\n        \n        // TODO: find the index of the peak using binary search\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 3,
            successMessage: 'SUMMIT REACHED — RIVAL PINNED',
            failMessage: 'SEARCH FAILED — the peak is at index 3.'
        }
    ],
    sorting: [
        {
            title: 'Threat Prioritization',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">SORTING — ASCENDING THREATS</div>
                <p style="color:#ccc;">Sort the detected threat levels in <strong>ascending</strong> order and store the sorted array in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let threats = [40, 12, 76, 3, 58, 21];\nlet result = threats;\n\n// TODO: sort threats ascending and assign to result\n`,
                python: `threats = [40, 12, 76, 3, 58, 21]\nresult = threats\n\n# TODO: sort threats ascending and assign to result\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int threats[] = {40, 12, 76, 3, 58, 21};\n    int result[] = {40, 12, 76, 3, 58, 21};\n    int n = 6;\n    \n    // TODO: sort result ascending\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    vector<int> threats = {40, 12, 76, 3, 58, 21};\n    vector<int> result = threats;\n    // TODO: sort threats ascending\n    return 0;\n}\n`,
                java: `import java.util.Arrays;\n\npublic class Solution {\n    public static void main(String[] args) {\n        int[] threats = {40, 12, 76, 3, 58, 21};\n        int[] result = threats;\n        // TODO: sort threats ascending\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => {
                let parsed = typeof result === 'string' ? JSON.parse(result) : result;
                return Array.isArray(parsed) && JSON.stringify(parsed) === JSON.stringify([3, 12, 21, 40, 58, 76]);
            },
            successMessage: 'THREATS REORDERED — QUEUE STABILIZED',
            failMessage: 'SORT FAILED — result is not in correct ascending order.'
        },
        {
            title: 'Priority Escalation',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">SORTING — DESCENDING ESCALATION</div>
                <p style="color:#ccc;">Sort the new threat levels in <strong>descending</strong> order (highest threat first) and store in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let threats = [15, 89, 4, 42, 67, 23, 8];\nlet result = threats;\n\n// TODO: sort threats descending and assign to result\n`,
                python: `threats = [15, 89, 4, 42, 67, 23, 8]\nresult = threats\n\n# TODO: sort threats descending and assign to result\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int threats[] = {15, 89, 4, 42, 67, 23, 8};\n    int result[] = {15, 89, 4, 42, 67, 23, 8};\n    int n = 7;\n    \n    // TODO: sort result descending\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> threats = {15, 89, 4, 42, 67, 23, 8};\n    vector<int> result = threats;\n    // TODO: sort threats descending\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] threats = {15, 89, 4, 42, 67, 23, 8};\n        int[] result = threats;\n        // TODO: sort threats descending\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => {
                let parsed = typeof result === 'string' ? JSON.parse(result) : result;
                return Array.isArray(parsed) && JSON.stringify(parsed) === JSON.stringify([89, 67, 42, 23, 15, 8, 4]);
            },
            successMessage: 'ESCALATION QUEUE LOCKED — HIGHEST THREATS FIRST',
            failMessage: 'SORT FAILED — result is not in correct descending order.'
        },
        {
            title: 'Median Threat Level',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">SORTING — MEDIAN</div>
                <p style="color:#ccc;">Sort the threat levels and store the <strong>median</strong> (the middle value of the sorted list) in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let threats = [9, 3, 7, 1, 5, 8, 2];\nlet result = 0;\n\n// TODO: sort the values and pick the middle one\n`,
                python: `threats = [9, 3, 7, 1, 5, 8, 2]\nresult = 0\n\n# TODO: sort the values and pick the middle one\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int threats[] = {9, 3, 7, 1, 5, 8, 2};\n    int n = 7;\n    int result = 0;\n    \n    // TODO: sort the values and pick the middle one\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> threats = {9, 3, 7, 1, 5, 8, 2};\n    int result = 0;\n    \n    // TODO: sort the values and pick the middle one\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] threats = {9, 3, 7, 1, 5, 8, 2};\n        int result = 0;\n        \n        // TODO: sort the values and pick the middle one\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 5,
            successMessage: 'MEDIAN THREAT ISOLATED — DAMAGE BOOST TUNED',
            failMessage: 'SORT FAILED — the median of the sorted list is 5.'
        },
        {
            title: 'Disorder Index',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">SORTING — COUNT INVERSIONS</div>
                <p style="color:#ccc;">An <strong>inversion</strong> is a pair of positions (i &lt; j) where <code>queue[i] &gt; queue[j]</code>. Count all inversions and store the total in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let queue = [2, 4, 1, 3, 5];\nlet result = 0;\n\n// TODO: count the inversions in queue\n`,
                python: `queue = [2, 4, 1, 3, 5]\nresult = 0\n\n# TODO: count the inversions in queue\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int queue[] = {2, 4, 1, 3, 5};\n    int n = 5;\n    int result = 0;\n    \n    // TODO: count the inversions in queue\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> queue = {2, 4, 1, 3, 5};\n    int result = 0;\n    \n    // TODO: count the inversions in queue\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] queue = {2, 4, 1, 3, 5};\n        int result = 0;\n        \n        // TODO: count the inversions in queue\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 3,
            successMessage: 'DISORDER MEASURED — QUEUE STABILIZED',
            failMessage: 'COUNT FAILED — the list has 3 inversions.'
        },
        {
            title: 'Merged Firewalls',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">SORTING — MERGE INTERVALS</div>
                <p style="color:#ccc;">Each firewall covers a range <code>[start, end]</code> (paired by index, listed in random order). Overlapping ranges merge into one. Store the <strong>number of merged ranges</strong> in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let starts = [8, 1, 15, 2, 9];\nlet ends = [10, 3, 18, 6, 12];\nlet result = 0;\n\n// TODO: sort the ranges by start and count the merged groups\n`,
                python: `starts = [8, 1, 15, 2, 9]\nends = [10, 3, 18, 6, 12]\nresult = 0\n\n# TODO: sort the ranges by start and count the merged groups\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int starts[] = {8, 1, 15, 2, 9};\n    int n = 5;\n    int ends[] = {10, 3, 18, 6, 12};\n    int m = 5;\n    int result = 0;\n    \n    // TODO: sort the ranges by start and count the merged groups\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> starts = {8, 1, 15, 2, 9};\n    vector<int> ends = {10, 3, 18, 6, 12};\n    int result = 0;\n    \n    // TODO: sort the ranges by start and count the merged groups\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] starts = {8, 1, 15, 2, 9};\n        int[] ends = {10, 3, 18, 6, 12};\n        int result = 0;\n        \n        // TODO: sort the ranges by start and count the merged groups\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 3,
            successMessage: 'FIREWALLS MERGED — OVERDRIVE ENGAGED',
            failMessage: 'MERGE FAILED — the ranges collapse into 3 groups.'
        },
        {
            title: 'Docking Bay Planner',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">SORTING — MINIMUM PLATFORMS</div>
                <p style="color:#ccc;">Trains arrive and depart at the given times (paired by index, times as HHMM). Find the <strong>minimum number of platforms</strong> needed so that no train waits, and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let arrive = [900, 940, 950, 1100, 1500, 1800];\nlet depart = [910, 1200, 1120, 1130, 1900, 2000];\nlet result = 0;\n\n// TODO: sort both lists and sweep to find the peak overlap\n`,
                python: `arrive = [900, 940, 950, 1100, 1500, 1800]\ndepart = [910, 1200, 1120, 1130, 1900, 2000]\nresult = 0\n\n# TODO: sort both lists and sweep to find the peak overlap\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int arrive[] = {900, 940, 950, 1100, 1500, 1800};\n    int n = 6;\n    int depart[] = {910, 1200, 1120, 1130, 1900, 2000};\n    int m = 6;\n    int result = 0;\n    \n    // TODO: sort both lists and sweep to find the peak overlap\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> arrive = {900, 940, 950, 1100, 1500, 1800};\n    vector<int> depart = {910, 1200, 1120, 1130, 1900, 2000};\n    int result = 0;\n    \n    // TODO: sort both lists and sweep to find the peak overlap\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] arrive = {900, 940, 950, 1100, 1500, 1800};\n        int[] depart = {910, 1200, 1120, 1130, 1900, 2000};\n        int result = 0;\n        \n        // TODO: sort both lists and sweep to find the peak overlap\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 3,
            successMessage: 'DOCKING BAYS ALLOCATED',
            failMessage: 'PLAN FAILED — at most 3 trains overlap, so 3 platforms are needed.'
        }
    ],
    stack_queue: [
        {
            title: 'Bracket Balance Validator',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">STACK — PARENTHESIS BALANCER</div>
                <p style="color:#ccc;">Determine if the bracket sequence <code>"(())"</code> is validly balanced.<br>
                Store <code>true</code> in <code>result</code> if balanced, otherwise <code>false</code>.</p>
            `,
            templates: {
                javascript: `let brackets = "(())";\nlet result = false;\n\n// TODO: return true if brackets are balanced, false otherwise\n`,
                python: `brackets = "(())"\nresult = False\n\n# TODO: set result to True if brackets are balanced\n`,
                c: `#include <stdio.h>\n#include <stdbool.h>\n\nint main() {\n    char brackets[] = "(())";\n    bool result = false;\n    \n    // TODO: set result to true if brackets are balanced\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string brackets = "(())";\n    bool result = false;\n    \n    // TODO: set result to true if brackets are balanced\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        String brackets = "(())";\n        boolean result = false;\n        \n        // TODO: set result to true if brackets are balanced\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Boolean(result) === true,
            successMessage: 'STACK STABILIZED — BRACKETS BALANCED',
            failMessage: 'VALIDATION FAILED — expected true for "(())".'
        },
        {
            title: 'Process Task Queue',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">QUEUE — FIFO TASK RUNNER</div>
                <p style="color:#ccc;">Simulate FIFO queue processing: pop the first item from <code>queue</code> (<code>[10, 20, 30]</code>) and store the popped element in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let queue = [10, 20, 30];\nlet result = 0;\n\n// TODO: extract the first element in queue\n`,
                python: `queue = [10, 20, 30]\nresult = 0\n\n# TODO: extract the first element in queue\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int queue[] = {10, 20, 30};\n    int result = 0;\n    \n    // TODO: extract first element in queue\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> queue = {10, 20, 30};\n    int result = 0;\n    \n    // TODO: extract first element in queue\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] queue = {10, 20, 30};\n        int result = 0;\n        \n        // TODO: extract first element in queue\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 10,
            successMessage: 'QUEUE DISPATCHED — FIRST TASK EXECUTED',
            failMessage: 'DISPATCH FAILED — result must equal the first queued item (10).'
        },
        {
            title: 'Postfix Reactor',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">STACK — POSTFIX EVALUATION</div>
                <p style="color:#ccc;">Evaluate the postfix expression stored as tokens. Non-negative tokens are numbers; <code>-1</code> means <strong>+</strong>, <code>-2</code> means <strong>-</strong>, <code>-3</code> means <strong>*</strong>. Use a stack and store the final value in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let tokens = [5, 3, -1, 8, 2, -2, -3];\nlet result = 0;\n\n// TODO: evaluate the postfix tokens with a stack\n`,
                python: `tokens = [5, 3, -1, 8, 2, -2, -3]\nresult = 0\n\n# TODO: evaluate the postfix tokens with a stack\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int tokens[] = {5, 3, -1, 8, 2, -2, -3};\n    int n = 7;\n    int result = 0;\n    \n    // TODO: evaluate the postfix tokens with a stack\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> tokens = {5, 3, -1, 8, 2, -2, -3};\n    int result = 0;\n    \n    // TODO: evaluate the postfix tokens with a stack\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] tokens = {5, 3, -1, 8, 2, -2, -3};\n        int result = 0;\n        \n        // TODO: evaluate the postfix tokens with a stack\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 48,
            successMessage: 'REACTOR EXPRESSION EVALUATED — SHIELD CHARGED',
            failMessage: 'EVALUATION FAILED — (5+3)*(8-2) equals 48.'
        },
        {
            title: 'Heat Wave Forecast',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">STACK — WAIT FOR WARMER DAY</div>
                <p style="color:#ccc;">For each day, count how many days you must wait for a <strong>warmer temperature</strong> (0 if none). Store the <strong>sum of all waits</strong> in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let temps = [73, 74, 75, 71, 69, 72, 76, 73];\nlet result = 0;\n\n// TODO: for each day find the wait until a warmer day, then add them up\n`,
                python: `temps = [73, 74, 75, 71, 69, 72, 76, 73]\nresult = 0\n\n# TODO: for each day find the wait until a warmer day, then add them up\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int temps[] = {73, 74, 75, 71, 69, 72, 76, 73};\n    int n = 8;\n    int result = 0;\n    \n    // TODO: for each day find the wait until a warmer day, then add them up\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> temps = {73, 74, 75, 71, 69, 72, 76, 73};\n    int result = 0;\n    \n    // TODO: for each day find the wait until a warmer day, then add them up\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] temps = {73, 74, 75, 71, 69, 72, 76, 73};\n        int result = 0;\n        \n        // TODO: for each day find the wait until a warmer day, then add them up\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 10,
            successMessage: 'FORECAST COMPUTED — KINETIC SHIELD TUNED',
            failMessage: 'FORECAST FAILED — the waits are 1,1,4,2,1,1,0,0 (sum 10).'
        },
        {
            title: 'Skyline Breach',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">STACK — LARGEST RECTANGLE</div>
                <p style="color:#ccc;">The values are bar heights in a histogram (each bar is 1 wide). Find the <strong>area of the largest rectangle</strong> that fits inside the bars and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let bars = [2, 1, 5, 6, 2, 3];\nlet result = 0;\n\n// TODO: find the largest rectangle area in the histogram\n`,
                python: `bars = [2, 1, 5, 6, 2, 3]\nresult = 0\n\n# TODO: find the largest rectangle area in the histogram\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int bars[] = {2, 1, 5, 6, 2, 3};\n    int n = 6;\n    int result = 0;\n    \n    // TODO: find the largest rectangle area in the histogram\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> bars = {2, 1, 5, 6, 2, 3};\n    int result = 0;\n    \n    // TODO: find the largest rectangle area in the histogram\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] bars = {2, 1, 5, 6, 2, 3};\n        int result = 0;\n        \n        // TODO: find the largest rectangle area in the histogram\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 10,
            successMessage: 'SKYLINE MAPPED — BREACH WINDOW FOUND',
            failMessage: 'MAPPING FAILED — the largest rectangle has area 10.'
        },
        {
            title: 'Valid Stack Sequence',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">STACK — PUSH / POP VALIDATION</div>
                <p style="color:#ccc;">Numbers are pushed onto a stack in the order of <code>pushed</code>. Can the pops happen in exactly the order of <code>popped</code>? Store <code>true</code> or <code>false</code> in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let pushed = [1, 2, 3, 4, 5];\nlet popped = [4, 5, 3, 2, 1];\nlet result = false;\n\n// TODO: simulate the stack to validate the pop order\n`,
                python: `pushed = [1, 2, 3, 4, 5]\npopped = [4, 5, 3, 2, 1]\nresult = False\n\n# TODO: simulate the stack to validate the pop order\n`,
                c: `#include <stdio.h>\n#include <stdbool.h>\n\nint main() {\n    int pushed[] = {1, 2, 3, 4, 5};\n    int n = 5;\n    int popped[] = {4, 5, 3, 2, 1};\n    int m = 5;\n    bool result = false;\n    \n    // TODO: simulate the stack to validate the pop order\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> pushed = {1, 2, 3, 4, 5};\n    vector<int> popped = {4, 5, 3, 2, 1};\n    bool result = false;\n    \n    // TODO: simulate the stack to validate the pop order\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] pushed = {1, 2, 3, 4, 5};\n        int[] popped = {4, 5, 3, 2, 1};\n        boolean result = false;\n        \n        // TODO: simulate the stack to validate the pop order\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Boolean(result) === true,
            successMessage: 'SEQUENCE VALIDATED — REFLECTOR ONLINE',
            failMessage: 'VALIDATION FAILED — popping 4,5,3,2,1 is possible (true).'
        }
    ],
    recursion: [
        {
            title: 'Factorial Core Calculator',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">RECURSION — FACTORIAL AMPLIFIER</div>
                <p style="color:#ccc;">Calculate <strong>5!</strong> (factorial of 5: 5 * 4 * 3 * 2 * 1) and store the total in <code>result</code>.</p>
            `,
            templates: {
                javascript: `function factorial(n) {\n    // TODO: base case + recursive case\n    return 0;\n}\nlet result = factorial(5);\n`,
                python: `def factorial(n):\n    # TODO: base case + recursive case\n    return 0\n\nresult = factorial(5)\n`,
                c: `#include <stdio.h>\n\nint factorial(int n) {\n    // TODO: base case + recursive case\n    return 0;\n}\n\nint main() {\n    int result = factorial(5);\n    return 0;\n}\n`,
                cpp: `#include <iostream>\nusing namespace std;\n\nint factorial(int n) {\n    // TODO: base case + recursive case\n    return 0;\n}\n\nint main() {\n    int result = factorial(5);\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static int factorial(int n) {\n        // TODO: base case + recursive case\n        return 0;\n    }\n    public static void main(String[] args) {\n        int result = factorial(5);\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 120,
            successMessage: 'RECURSIVE AMPLITUDE COMPUTED — POWER OPTIMIZED',
            failMessage: 'CALCULATION FAILED — 5! should equal 120.'
        },
        {
            title: 'Recursive Fibonacci Pulse',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">RECURSION — FIBONACCI HARMONIC</div>
                <p style="color:#ccc;">Find the 6th Fibonacci number (where fib(1)=1, fib(2)=1, fib(3)=2, fib(4)=3, fib(5)=5, fib(6)=8) and store in <code>result</code>.</p>
            `,
            templates: {
                javascript: `function fib(n) {\n    // TODO: base cases (n <= 2) + recursive case\n    return 0;\n}\nlet result = fib(6);\n`,
                python: `def fib(n):\n    # TODO: base cases (n <= 2) + recursive case\n    return 0\n\nresult = fib(6)\n`,
                c: `#include <stdio.h>\n\nint fib(int n) {\n    // TODO: base cases (n <= 2) + recursive case\n    return 0;\n}\n\nint main() {\n    int result = fib(6);\n    return 0;\n}\n`,
                cpp: `#include <iostream>\nusing namespace std;\n\nint fib(int n) {\n    // TODO: base cases (n <= 2) + recursive case\n    return 0;\n}\n\nint main() {\n    int result = fib(6);\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static int fib(int n) {\n        // TODO: base cases (n <= 2) + recursive case\n        return 0;\n    }\n    public static void main(String[] args) {\n        int result = fib(6);\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 8,
            successMessage: 'HARMONIC PULSE ALIGNED — DECOY READY',
            failMessage: 'PULSE FAILED — 6th Fibonacci number is 8.'
        },
        {
            title: 'Digit Cascade',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">RECURSION — DIGIT SUM</div>
                <p style="color:#ccc;">Write a recursive function <code>digitSum(n)</code> that adds up every digit of <strong>98765</strong>. Store the total in <code>result</code>.</p>
            `,
            templates: {
                javascript: `function digitSum(n) {\n    // TODO: base case + recursive case (peel off the last digit)\n    return 0;\n}\nlet result = digitSum(98765);\n`,
                python: `def digitSum(n):\n    # TODO: base case + recursive case (peel off the last digit)\n    return 0\n\nresult = digitSum(98765)\n`,
                c: `#include <stdio.h>\n\nint digitSum(int n) {\n    // TODO: base case + recursive case (peel off the last digit)\n    return 0;\n}\n\nint main() {\n    int result = digitSum(98765);\n    return 0;\n}\n`,
                cpp: `#include <iostream>\nusing namespace std;\n\nint digitSum(int n) {\n    // TODO: base case + recursive case (peel off the last digit)\n    return 0;\n}\n\nint main() {\n    int result = digitSum(98765);\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static int digitSum(int n) {\n        // TODO: base case + recursive case (peel off the last digit)\n        return 0;\n    }\n    public static void main(String[] args) {\n        int result = digitSum(98765);\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 35,
            successMessage: 'DIGIT CASCADE RESOLVED — CLONE STABLE',
            failMessage: 'CASCADE FAILED — 9+8+7+6+5 equals 35.'
        },
        {
            title: 'Stairwell Routes',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">RECURSION — CLIMBING STAIRS</div>
                <p style="color:#ccc;">You can climb <strong>1, 2 or 3 steps</strong> at a time. Write a recursive function <code>ways(n)</code> that counts the distinct ways to climb <strong>8 steps</strong>. Store the count in <code>result</code>.</p>
            `,
            templates: {
                javascript: `function ways(n) {\n    // TODO: base cases + recursive case\n    return 0;\n}\nlet result = ways(8);\n`,
                python: `def ways(n):\n    # TODO: base cases + recursive case\n    return 0\n\nresult = ways(8)\n`,
                c: `#include <stdio.h>\n\nint ways(int n) {\n    // TODO: base cases + recursive case\n    return 0;\n}\n\nint main() {\n    int result = ways(8);\n    return 0;\n}\n`,
                cpp: `#include <iostream>\nusing namespace std;\n\nint ways(int n) {\n    // TODO: base cases + recursive case\n    return 0;\n}\n\nint main() {\n    int result = ways(8);\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static int ways(int n) {\n        // TODO: base cases + recursive case\n        return 0;\n    }\n    public static void main(String[] args) {\n        int result = ways(8);\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 81,
            successMessage: 'STAIRWELL MAPPED — HOLOGRAM SPLIT',
            failMessage: 'MAPPING FAILED — there are 81 ways to climb 8 steps.'
        },
        {
            title: 'Subset Breaker',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">RECURSION — SUBSET SUM COUNT</div>
                <p style="color:#ccc;">Write a recursive function <code>countSubsets(nums, n, idx, target)</code> that counts the subsets of <code>nums</code> whose values add up to <strong>9</strong>. Store the count in <code>result</code>.</p>
            `,
            templates: {
                javascript: `function countSubsets(nums, n, idx, target) {\n    // TODO: include / exclude recursion\n    return 0;\n}\nlet nums = [3, 34, 4, 12, 5, 2];\nlet result = countSubsets(nums, 6, 0, 9);\n`,
                python: `def countSubsets(nums, n, idx, target):\n    # TODO: include / exclude recursion\n    return 0\n\nnums = [3, 34, 4, 12, 5, 2]\nresult = countSubsets(nums, 6, 0, 9)\n`,
                c: `#include <stdio.h>\n\nint countSubsets(int nums[], int n, int idx, int target) {\n    // TODO: include / exclude recursion\n    return 0;\n}\n\nint main() {\n    int nums[] = {3, 34, 4, 12, 5, 2};\n    int n = 6;\n    int result = countSubsets(nums, 6, 0, 9);\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint countSubsets(vector<int>& nums, int n, int idx, int target) {\n    // TODO: include / exclude recursion\n    return 0;\n}\n\nint main() {\n    vector<int> nums = {3, 34, 4, 12, 5, 2};\n    int result = countSubsets(nums, 6, 0, 9);\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static int countSubsets(int[] nums, int n, int idx, int target) {\n        // TODO: include / exclude recursion\n        return 0;\n    }\n    public static void main(String[] args) {\n        int[] nums = {3, 34, 4, 12, 5, 2};\n        int result = countSubsets(nums, 6, 0, 9);\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 2,
            successMessage: 'SUBSETS ENUMERATED — DECOY SWARM ONLINE',
            failMessage: 'ENUMERATION FAILED — exactly 2 subsets sum to 9 ({4,5} and {3,4,2}).'
        },
        {
            title: 'Queen Lockdown',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">RECURSION — N-QUEENS</div>
                <p style="color:#ccc;">Place <strong>5 queens</strong> on a 5×5 board so none attack each other. Write <code>place(row, n, cols)</code> where <code>cols[r]</code> is the column of the queen in row <code>r</code>, and count all valid arrangements. Store the count in <code>result</code>.</p>
            `,
            templates: {
                javascript: `function place(row, n, cols) {\n    // TODO: try each column per row, recurse on safe placements, count the full boards\n    return 0;\n}\nlet cols = [0, 0, 0, 0, 0];\nlet result = place(0, 5, cols);\n`,
                python: `def place(row, n, cols):\n    # TODO: try each column per row, recurse on safe placements, count the full boards\n    return 0\n\ncols = [0, 0, 0, 0, 0]\nresult = place(0, 5, cols)\n`,
                c: `#include <stdio.h>\n\nint place(int row, int n, int cols[]) {\n    // TODO: try each column per row, recurse on safe placements, count the full boards\n    return 0;\n}\n\nint main() {\n    int cols[] = {0, 0, 0, 0, 0};\n    int n = 5;\n    int result = place(0, 5, cols);\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint place(int row, int n, vector<int>& cols) {\n    // TODO: try each column per row, recurse on safe placements, count the full boards\n    return 0;\n}\n\nint main() {\n    vector<int> cols = {0, 0, 0, 0, 0};\n    int result = place(0, 5, cols);\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static int place(int row, int n, int[] cols) {\n        // TODO: try each column per row, recurse on safe placements, count the full boards\n        return 0;\n    }\n    public static void main(String[] args) {\n        int[] cols = {0, 0, 0, 0, 0};\n        int result = place(0, 5, cols);\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 10,
            successMessage: 'LOCKDOWN GRID SOLVED — PHASE LOCK ENGAGED',
            failMessage: 'SOLVE FAILED — a 5×5 board has 10 valid queen layouts.'
        }
    ],
    graphs: [
        {
            title: 'Node Reachability Check',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">GRAPHS — NODE ADJACENCY SEARCH</div>
                <p style="color:#ccc;">Check if node <strong>'A'</strong> is connected to node <strong>'C'</strong> in graph <code>{ A: ['B', 'C'], B: ['D'], C: [] }</code>.<br>
                Store <code>true</code> in <code>result</code> if connected, otherwise <code>false</code>.</p>
            `,
            templates: {
                javascript: `let graph = { A: ['B', 'C'], B: ['D'], C: [] };\nlet result = false;\n\n// TODO: set result to true if A is directly connected to C\n`,
                python: `graph = { 'A': ['B', 'C'], 'B': ['D'], 'C': [] }\nresult = False\n\n# TODO: set result to True if A is directly connected to C\n`,
                c: `#include <stdio.h>\n#include <stdbool.h>\n\nint main() {\n    // Nodes: A=0, B=1, C=2, D=3.  Edge i goes from[i] -> to[i]\n    int from[] = {0, 0, 1};\n    int to[] = {1, 2, 3};\n    int m = 3;\n    bool result = false;\n    \n    // TODO: set result to true if there is an edge A(0) -> C(2)\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Nodes: A=0, B=1, C=2, D=3.  Edge i goes from[i] -> to[i]\n    vector<int> from = {0, 0, 1};\n    vector<int> to = {1, 2, 3};\n    bool result = false;\n    \n    // TODO: set result to true if there is an edge A(0) -> C(2)\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        // Nodes: A=0, B=1, C=2, D=3.  Edge i goes from[i] -> to[i]\n        int[] from = {0, 0, 1};\n        int[] to = {1, 2, 3};\n        boolean result = false;\n        \n        // TODO: set result to true if there is an edge A(0) -> C(2)\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Boolean(result) === true,
            successMessage: 'PATHWAY VERIFIED — TELEPORT ROUTE LOCKED',
            failMessage: 'PATHWAY FAILED — node C is adjacent to A.'
        },
        {
            title: 'Shortest Hop Calculator',
            difficulty: 'easy',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">GRAPHS — BREADTH-FIRST STEP COUNT</div>
                <p style="color:#ccc;">Count the minimum edge hops from Node 1 to Node 3 in graph <code>1 -> 2 -> 3</code>. Store the hop count in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let path = [1, 2, 3]; // Node 1 -> 2 -> 3\nlet result = 0;\n\n// TODO: count the edge hops from Node 1 to Node 3\n`,
                python: `path = [1, 2, 3]  # Node 1 -> 2 -> 3\nresult = 0\n\n# TODO: count the edge hops from Node 1 to Node 3\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int path[] = {1, 2, 3};   // Node 1 -> 2 -> 3\n    int n = 3;\n    int result = 0;\n    \n    // TODO: count the edge hops from Node 1 to Node 3\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> path = {1, 2, 3};   // Node 1 -> 2 -> 3\n    int result = 0;\n    \n    // TODO: count the edge hops from Node 1 to Node 3\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] path = {1, 2, 3};   // Node 1 -> 2 -> 3\n        int result = 0;\n        \n        // TODO: count the edge hops from Node 1 to Node 3\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 2,
            successMessage: 'PHASE SHIFT CALIBRATED — WARP VECTOR READY',
            failMessage: 'CALIBRATION FAILED — hop distance from 1 to 3 is 2.'
        },
        {
            title: 'Isolated Clusters',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">GRAPHS — CONNECTED COMPONENTS</div>
                <p style="color:#ccc;">There are <strong>7 nodes</strong> (0–6) and undirected edges <code>from[i] — to[i]</code>. Count the <strong>connected components</strong> (isolated nodes count too) and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let from = [0, 1, 3, 4];\nlet to = [1, 2, 4, 5];\nlet result = 0;\n\n// TODO: count connected components among nodes 0..6\n`,
                python: `frm = [0, 1, 3, 4]\nto = [1, 2, 4, 5]\n# note: 'from' is a Python keyword, so that list is called frm\nresult = 0\n\n# TODO: count connected components among nodes 0..6\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int from[] = {0, 1, 3, 4};\n    int n = 4;\n    int to[] = {1, 2, 4, 5};\n    int m = 4;\n    int result = 0;\n    \n    // TODO: count connected components among nodes 0..6\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> from = {0, 1, 3, 4};\n    vector<int> to = {1, 2, 4, 5};\n    int result = 0;\n    \n    // TODO: count connected components among nodes 0..6\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] from = {0, 1, 3, 4};\n        int[] to = {1, 2, 4, 5};\n        int result = 0;\n        \n        // TODO: count connected components among nodes 0..6\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 3,
            successMessage: 'CLUSTERS COUNTED — PHASE SHIFT MAPPED',
            failMessage: 'COUNT FAILED — the graph has 3 connected components.'
        },
        {
            title: 'Fewest Hops',
            difficulty: 'medium',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">GRAPHS — BFS SHORTEST PATH</div>
                <p style="color:#ccc;">Nodes are 0–5 with undirected edges <code>from[i] — to[i]</code>. Use breadth-first search to find the <strong>minimum number of hops from node 0 to node 5</strong> and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let from = [0, 0, 1, 2, 3, 4];\nlet to = [1, 2, 3, 3, 4, 5];\nlet result = 0;\n\n// TODO: BFS from node 0 and report the hop count to node 5\n`,
                python: `frm = [0, 0, 1, 2, 3, 4]\nto = [1, 2, 3, 3, 4, 5]\n# note: 'from' is a Python keyword, so that list is called frm\nresult = 0\n\n# TODO: BFS from node 0 and report the hop count to node 5\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int from[] = {0, 0, 1, 2, 3, 4};\n    int n = 6;\n    int to[] = {1, 2, 3, 3, 4, 5};\n    int m = 6;\n    int result = 0;\n    \n    // TODO: BFS from node 0 and report the hop count to node 5\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> from = {0, 0, 1, 2, 3, 4};\n    vector<int> to = {1, 2, 3, 3, 4, 5};\n    int result = 0;\n    \n    // TODO: BFS from node 0 and report the hop count to node 5\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] from = {0, 0, 1, 2, 3, 4};\n        int[] to = {1, 2, 3, 3, 4, 5};\n        int result = 0;\n        \n        // TODO: BFS from node 0 and report the hop count to node 5\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 4,
            successMessage: 'SHORTEST ROUTE LOCKED — WARP VECTOR SET',
            failMessage: 'ROUTE FAILED — node 5 is 4 hops from node 0.'
        },
        {
            title: 'Feedback Loop',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">GRAPHS — CYCLE DETECTION</div>
                <p style="color:#ccc;">Nodes are 0–4 with <strong>directed</strong> edges <code>from[i] → to[i]</code>. Store <code>true</code> in <code>result</code> if the graph contains a <strong>cycle</strong>, otherwise <code>false</code>.</p>
            `,
            templates: {
                javascript: `let from = [0, 1, 2, 3, 3];\nlet to = [1, 2, 3, 1, 4];\nlet result = false;\n\n// TODO: detect whether the directed graph has a cycle\n`,
                python: `frm = [0, 1, 2, 3, 3]\nto = [1, 2, 3, 1, 4]\n# note: 'from' is a Python keyword, so that list is called frm\nresult = False\n\n# TODO: detect whether the directed graph has a cycle\n`,
                c: `#include <stdio.h>\n#include <stdbool.h>\n\nint main() {\n    int from[] = {0, 1, 2, 3, 3};\n    int n = 5;\n    int to[] = {1, 2, 3, 1, 4};\n    int m = 5;\n    bool result = false;\n    \n    // TODO: detect whether the directed graph has a cycle\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> from = {0, 1, 2, 3, 3};\n    vector<int> to = {1, 2, 3, 1, 4};\n    bool result = false;\n    \n    // TODO: detect whether the directed graph has a cycle\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] from = {0, 1, 2, 3, 3};\n        int[] to = {1, 2, 3, 1, 4};\n        boolean result = false;\n        \n        // TODO: detect whether the directed graph has a cycle\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Boolean(result) === true,
            successMessage: 'FEEDBACK LOOP DETECTED — TELEPORT LOCKED',
            failMessage: 'DETECTION FAILED — the edges 1→2→3→1 form a cycle (true).'
        },
        {
            title: 'Cheapest Route',
            difficulty: 'hard',
            description: `
                <div style="font-size:1.15rem;color:#00ff41;font-weight:bold;margin-bottom:8px;">GRAPHS — WEIGHTED SHORTEST PATH</div>
                <p style="color:#ccc;">Nodes are 0–4. Directed edge <code>from[i] → to[i]</code> costs <code>cost[i]</code>. Find the <strong>cheapest total cost from node 0 to node 4</strong> (Dijkstra / Bellman-Ford) and store it in <code>result</code>.</p>
            `,
            templates: {
                javascript: `let from = [0, 0, 1, 2, 1, 3];\nlet to = [1, 2, 3, 3, 2, 4];\nlet cost = [4, 1, 1, 5, 2, 3];\nlet result = 0;\n\n// TODO: find the minimum cost path from node 0 to node 4\n`,
                python: `frm = [0, 0, 1, 2, 1, 3]\nto = [1, 2, 3, 3, 2, 4]\ncost = [4, 1, 1, 5, 2, 3]\n# note: 'from' is a Python keyword, so that list is called frm\nresult = 0\n\n# TODO: find the minimum cost path from node 0 to node 4\n`,
                c: `#include <stdio.h>\n\nint main() {\n    int from[] = {0, 0, 1, 2, 1, 3};\n    int n = 6;\n    int to[] = {1, 2, 3, 3, 2, 4};\n    int m = 6;\n    int cost[] = {4, 1, 1, 5, 2, 3};\n    int k = 6;\n    int result = 0;\n    \n    // TODO: find the minimum cost path from node 0 to node 4\n    return 0;\n}\n`,
                cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> from = {0, 0, 1, 2, 1, 3};\n    vector<int> to = {1, 2, 3, 3, 2, 4};\n    vector<int> cost = {4, 1, 1, 5, 2, 3};\n    int result = 0;\n    \n    // TODO: find the minimum cost path from node 0 to node 4\n    return 0;\n}\n`,
                java: `public class Solution {\n    public static void main(String[] args) {\n        int[] from = {0, 0, 1, 2, 1, 3};\n        int[] to = {1, 2, 3, 3, 2, 4};\n        int[] cost = {4, 1, 1, 5, 2, 3};\n        int result = 0;\n        \n        // TODO: find the minimum cost path from node 0 to node 4\n    }\n}\n`
            },
            getProxy: () => ({}),
            validate: (proxy, result) => Number(result) === 8,
            successMessage: 'CHEAPEST ROUTE FOUND — PHASE SHIFT AMPLIFIED',
            failMessage: 'ROUTING FAILED — the cheapest path from 0 to 4 costs 8.'
        }
    ]
};

// Questions for a topic, narrowed to the chosen difficulty ('easy' | 'medium' | 'hard').
function getPool(topic, difficulty) {
    const list = CHALLENGES[topic];
    if (!list) return [];
    return difficulty ? list.filter(c => c.difficulty === difficulty) : list;
}

function getChallenge(topic, difficulty, cycleIndex) {
    const list = getPool(topic, difficulty);
    if (!list.length) return null;
    const challenge = list[Math.min(cycleIndex, list.length - 1)];
    // Fallback initialCode to javascript template for backwards compatibility
    if (challenge && !challenge.initialCode) {
        challenge.initialCode = challenge.templates.javascript;
    }
    return challenge;
}

function getTopicCount(topic, difficulty) {
    return getPool(topic, difficulty).length;
}

// A question that has not been used yet this level (usedTitles). Order of preference:
// 1) same topic + difficulty, 2) same difficulty from the other topics, 3) same topic at nearby
// difficulties, 4) anything left. Every note therefore gets a different question.
function getUniqueChallenge(topic, difficulty, usedTitles) {
    const used = new Set(usedTitles || []);
    const topics = Object.keys(CHALLENGES);
    const others = topics.slice(topics.indexOf(topic) + 1).concat(topics.slice(0, Math.max(0, topics.indexOf(topic))));
    const diffs = ['easy', 'medium', 'hard'];
    const di = Math.max(0, diffs.indexOf(difficulty));
    const nearby = diffs.filter(d => d !== difficulty).sort((a, b) => Math.abs(diffs.indexOf(a) - di) - Math.abs(diffs.indexOf(b) - di));
    const order = [getPool(topic, difficulty)];
    others.forEach(t => order.push(getPool(t, difficulty)));
    nearby.forEach(d => order.push(getPool(topic, d)));
    topics.forEach(t => nearby.forEach(d => order.push(getPool(t, d))));
    for (const pool of order) {
        const c = pool.find(q => !used.has(q.title));
        if (c) {
            if (!c.initialCode) c.initialCode = c.templates.javascript;
            return c;
        }
    }
    return null;
}

export { getChallenge, getTopicCount, getUniqueChallenge };
