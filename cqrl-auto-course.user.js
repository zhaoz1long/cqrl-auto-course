// ==UserScript==
// @name         重庆人社培训网 - 自动下一节 + 稳定课程切换
// @namespace    http://tampermonkey.net/
// @version      3.1
// @description  自动播放下一节 + 自动切换下一门课程（稳定版）
// @author       zhaoz1long
// @match        https://cqrl.21tb.com/*
// @run-at       document-end
// @grant        GM_setValue
// @grant        GM_getValue
// ==/UserScript==

(function () {
    'use strict';


    let COURSE_URL_TEMPLATE =
        sessionStorage.getItem(
            "COURSE_URL_TEMPLATE"
        );
    let RECORD_MODE =
        GM_getValue(
            "RECORD_MODE",
            false
        );

    let COURSE_LIST =
        JSON.parse(
            GM_getValue(
                "COURSE_LIST",
                "[]"
            )
        );
    function createControlPanel() {

        const panel = document.createElement("div");

        panel.style.cssText = `
    position: fixed;
    top: 100px;
    right: 20px;
    z-index: 99999999;

    background: white;
    border: 1px solid #dcdfe6;
    border-radius: 8px;

    padding: 10px;

    box-shadow: 0 2px 12px rgba(0,0,0,.15);

    display: flex;
    flex-direction: column;

    gap: 8px;

    min-width: 120px;
`;

    // =====================
    // 录制按钮
    // =====================

    const recordBtn =
          document.createElement("button");

    recordBtn.innerText =
        RECORD_MODE
        ? "录制课程 ON"
    : "录制课程 OFF";

    recordBtn.onclick = () => {

        RECORD_MODE = !RECORD_MODE;

        GM_setValue(
            "RECORD_MODE",
            RECORD_MODE
        );

        recordBtn.innerText =
            RECORD_MODE
            ? "录制课程 ON"
        : "录制课程 OFF";

        console.log(
            "录制模式:",
            RECORD_MODE
        );
    };

    // =====================
    // 查看课程
    // =====================

    const showBtn =
          document.createElement("button");

    showBtn.innerText = "查看课程";

    showBtn.onclick = () => {

        COURSE_LIST =
            JSON.parse(
            GM_getValue(
                "COURSE_LIST",
                "[]"
            )
        );

        if (COURSE_LIST.length === 0) {

            alert("暂无课程");

            return;
        }

        let msg =
            "当前课程列表：\n\n";

        COURSE_LIST.forEach(
            (course, index) => {

                msg +=
                    `${index + 1}. ${course.name}\n`;

                msg +=
                    `ID: ${course.id}\n\n`;
            }
        );

        alert(msg);
    };

    // =====================
    // 清空课程
    // =====================

    const clearBtn =
          document.createElement("button");

    clearBtn.innerText = "清空课程";

    clearBtn.onclick = () => {

        if (
            !confirm(
                "确定清空所有课程吗？"
            )
        ) {
            return;
        }

        COURSE_LIST = [];

        GM_setValue(
            "COURSE_LIST",
            "[]"
        );

        alert("课程已清空");

        console.log(
            "课程列表已清空"
        );
    };

    // =====================
    // 按钮样式
    // =====================

    [
        recordBtn,
        showBtn,
        clearBtn
    ].forEach(btn => {

        btn.style.cssText = `
        width: 100%;
        height: 36px;

        border: none;
        border-radius: 4px;

        background: #409EFF;
        color: white;

        cursor: pointer;

        font-size: 14px;

        transition: all .2s;
    `;

        btn.onmouseenter = () => {
            btn.style.opacity = "0.85";
        };

        btn.onmouseleave = () => {
            btn.style.opacity = "1";
        };
    });

    panel.appendChild(recordBtn);
    panel.appendChild(showBtn);
    panel.appendChild(clearBtn);

    document.body.appendChild(panel);
}
    function recordCourseId() {

        if (!RECORD_MODE) return;

        const courseId =
              new URL(location.href)
        .searchParams
        .get("courseId");

        if (!courseId) return;

        const courseName =
              document.title.trim();

        const exists =
              COURSE_LIST.some(
                  item => item.id === courseId
              );

        if (exists) return;

        COURSE_LIST.push({
            id: courseId,
            name: courseName
        });

        GM_setValue(
            "COURSE_LIST",
            JSON.stringify(COURSE_LIST)
        );

        console.log(
            "[录制成功]",
            courseName,
            courseId
        );
    }

    function initUrlTemplate() {

        if (COURSE_URL_TEMPLATE) {

            console.log(
                "已存在模板:",
                COURSE_URL_TEMPLATE
            );

            return;
        }

        const href = window.location.href;

        if (
            !href.includes(
                "courseStudyItem.learn.do"
            )
        ) {
            return;
        }

        const url = new URL(href);

        url.searchParams.set(
            "courseId",
            "__COURSE_ID__"
        );

        COURSE_URL_TEMPLATE =
            url.toString();

        sessionStorage.setItem(
            "COURSE_URL_TEMPLATE",
            COURSE_URL_TEMPLATE
        );

        console.log(
            "保存模板:",
            COURSE_URL_TEMPLATE
        );
    }
    let currentIndex = -1;
    let courseEndDone = false;
    let lastClickTime = 0;

    function log(...args) {
        console.log('[自动课程]', ...args);
    }

    // =====================
    // 初始化当前课程索引（关键修复点）
    // =====================
    function initIndex() {

        const href = window.location.href;

        currentIndex =
            COURSE_LIST.findIndex(
            item =>
            href.includes(item.id)
        );

        log(
            '初始化课程索引:',
            currentIndex
        );
    }

    // =====================
    // 找“下一节”
    // =====================
    function findNextButton() {
        const buttons = document.querySelectorAll('button');
        for (const btn of buttons) {
            const text = btn.textContent.trim();
            if (text.includes('下一节')) return btn;
        }
        return null;
    }

    // =====================
    // 判断最后一节
    // =====================
    function findCourseEndMarker() {
        return document.body.innerText.includes('已是最后一节');
    }

    // =====================
    // 自动点击下一节
    // =====================
    function tryClickNextSection() {
        if (courseEndDone) return;

        const btn = findNextButton();
        if (!btn) return;

        const now = Date.now();
        if (now - lastClickTime < 4000) return;

        lastClickTime = now;

        log('点击下一节');
        btn.click();
    }

    // =====================
    // 切换课程（核心修复）
    // =====================
    function navigateToNextCourse() {

        const nextIndex =
              currentIndex + 1;

        if (
            nextIndex >=
            COURSE_LIST.length
        ) {

            console.log(
                "🎉 全部课程完成"
            );

            return;
        }

        const nextCourse =
              COURSE_LIST[nextIndex];

        console.log(
            "下一课程：",
            nextCourse.name
        );

        const targetUrl =
              COURSE_URL_TEMPLATE.replace(
                  "__COURSE_ID__",
                  nextCourse.id
              );

        console.log(
            "跳转地址：",
            targetUrl
        );

        window.location.href =
            targetUrl;
    }

    // =====================
    // 检测课程结束
    // =====================
    function tryDetectCourseEnd() {

        if (courseEndDone) return;

        if (!findCourseEndMarker()) return;

        courseEndDone = true;

        log('检测到课程结束');

        setTimeout(() => {
            navigateToNextCourse();
        }, 800);
    }

    // =====================
    // 主循环（避免 MutationObserver 不稳定）
    // =====================
    setInterval(() => {
        tryClickNextSection();
        tryDetectCourseEnd();
    }, 2000);

    // =====================
    // 启动
    // =====================
    initIndex();
    initUrlTemplate();
    createControlPanel();
    log('脚本已启动');
    if (RECORD_MODE) {
        setTimeout(() => {
            recordCourseId();
        }, 2000);
    }
})();
