// 测试文件 - 在这个文件中测试allNotEmpty方法补全

const numbers: number[] = [1, 2, 3, 4, 5];
const strings: string[] = ['a', 'b', 'c'];
const mixed: Array<string | null> = ['hello', null, 'world'];
const users: { name: string; age: number }[] = [
    { name: 'Alice', age: 25 },
    { name: 'Bob', age: 30 }
];

// 在这些变量后面输入点号(.)应该能看到allNotEmpty方法补全
// 示例：
// numbers.   <- 这里应该显示allNotEmpty补全
// strings.   <- 这里应该显示allNotEmpty补全
// mixed.     <- 这里应该显示allNotEmpty补全
// users.     <- 这里应该显示allNotEmpty补全

// 非数组类型不应该显示allNotEmpty补全
const singleNumber = 42;
const obj = { name: 'test' };

// singleNumber.   <- 这里不应该显示allNotEmpty补全
// obj.            <- 这里不应该显示allNotEmpty补全