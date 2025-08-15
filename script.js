
function request(req_body){
    return new Promise((resolve, reject)=> {
        fetch(SERVER_URI, {
            method: 'POST',
            "Content-Type" : "application/json",
            body: JSON.stringify(req_body),
        })
        .then(response => {
            if (!response.ok) {
                throw new Error(`${response.status}: ${response.statusText}`);
            }
            return response.json();
        })
        .then(data => {
            console.log(data);
            if(data.error){
                reject(data);
            }else{
                resolve(data);
            }
        })
        .catch(error => {
            console.error(error);
            alert(error);
            reject(error);
        });
    });
}

function make_room(){//ルーム作成
    $("#home_menu").hide();
    $("#build_window").show();
    $("#user_window_example #add_counter").on("click",() => {//ユーザー例のカウンター追加トリガ
        $("#user_window_example #counters").append(`
            <div class="counter">
                <input type="text" class="short_input" id="counter_name" placeholder="カウンター名"><br>
                <input type="number" class="short_input" id="counter_number" placeholder="初期値">
                <button id="delete">削除</button>
            </div>
        `);
        let counter = $("#user_window_example #counters .counter:last");//追加されたカウンタ
        counter.children("#delete").on("click",() => {//追加されたカウンタの削除トリガ
            counter.remove();
        });
    });
    $("#independent_boxes #add_box").on("click",() => {//独立ボックス追加トリガ
        $("#independent_boxes #boxes").append(`
            <div class="common_box">
                <input type="text" class="long_input" id="box-name" placeholder="ボックス名">
                <img class="icon" src="source/box.svg">
                <div id="counters" class="side">
                    <div class="counter">
                        <input type="text" class="short_input" id="counter_name" placeholder="カウンター名"><br>
                        <input type="number" class="short_input" id="counter_number" placeholder="初期値">
                    </div>
                </div>
                <button id="add_counter">カウンター追加+</button><button id="delete">ボックス削除</button>
            </div>
        `);
        let box = $("#independent_boxes #boxes .common_box:last");//追加されたボックス
        box.children("#delete").on("click",() => {//追加されたボックスの削除トリガ
            box.remove();
        });
        box.children("#add_counter").on("click",() => {//追加されたボックスのカウンタ追加トリガ
            box.children("#counters").append(`
                <div class="counter">
                    <input type="text" class="short_input" id="counter_name" placeholder="カウンター名"><br>
                    <input type="number" class="short_input" id="counter_number" placeholder="初期値">
                    <button id="delete">削除</button>
                </div>
            `);
            let counter = box.find("#counters .counter:last");//追加されたボックスの追加されたカウンタ
            counter.children("#delete").on("click",() => {//追加されたボックスの追加されたカウンタの削除トリガ
                counter.remove();
            });
        });
    });
    $("#makeaccept-trg").on("click",() => {//決定トリガ
        let room_name = $("#make-room-name").val();
        if(room_name){//入力されているか
            let options = {
                user:{counters:[]},
                boxes:[]
            }
            let unentered = false;
            $("#user_window_example #counters .counter").each(function() {//ユーザー例のカウンタ抽出
                counter = $(this);
                let name = counter.children("#counter_name").val();
                let init_val = Number(counter.children("#counter_number").val());
                if(name){
                    options.user.counters.push({
                        name:name,
                        init_val:init_val,
                    });
                }else{
                    unentered = true;//入力されていない
                }
            });
            $("#independent_boxes #boxes .common_box").each(function() {//独立ボックスの抽出
                box = $(this);
                let counters = [];
                box.find("#counters .counter").each(function() {//独立ボックス内のカウンタ抽出
                    counter = $(this);
                    let name = counter.children("#counter_name").val();
                    let init_val = Number(counter.children("#counter_number").val());
                    if(name){
                        counters.push({
                            name:name,
                            init_val:init_val,
                        });
                    }else{
                        unentered = true;//入力されていない
                    }
                });
                let box_name = box.children("#box-name").val();
                if(box_name){
                    options.boxes.push({
                        name:box_name,
                        counters:counters,
                    });
                }else{
                    unentered = true;//入力されていない
                }
            });

            if(!unentered){//すべて入力済み
                console.log(options);
                $("#loading").show();
                request({
                    type:"create_room",
                    room_name: room_name,
                    user_name: my_name,
                    structure: options,
                })
                .then(data => {
                    if(data.result == "success"){
                        $("#build_window").hide();
                        $("#room_window").show();
                        render(data.room_data);
                        $("#loading").hide();
                    }else if(data.result == "existed"){
                        if(confirm(`"${room_name}"という名前のルームは ${new Date(data.room_data.create_date*1000).toLocaleString('ja-JP')} に作成されています。リセットしてから参加しますか？`)){
                            $("#loading").hide();
                            $("#removing").show();
                            request({
                                type:"reset_room",
                                room_name: room_name,
                                user_name: my_name,
                                structure: options,
                            }).then(data => {
                                $("#removing").hide();
                                $("#build_window").hide();
                                $("#room_window").show();
                                render(data.room_data);
                            }).catch(error => {
                                console.error(error);
                                alert(error);
                                $("#removing").hide();
                            });
                        }else{
                            $("#loading").hide();
                        }
                    }
                })
                .catch(error => {
                    console.error(error);
                    alert(error);
                    $("#loading").hide();
                });
            }else{
                alert("すべてのカウンター、ボックスに名前と初期値を入力してください。");
            }
        }else{
            alert("ルーム名を入力してください。");
        }
    });
    
}

function join_room(room_name){
    //ルーム情報取得
    $("#loading").show();
    request({
        type:"get_room",
        room_name:room_name,
    }).then(data => {
        let room_data = data.room_data;
        $("#loading").hide();
        if(data.result == "success"){
            // 自分がregisterされているかチェック
            if(room_data.log.some(log => log.type == "register" && log.user_name == my_name)){

                //登録済み
                $("#home_menu").hide();
                $("#room_window").show();
                render(room_data);
            }else{
                //未登録
                $("#registering").show();
                request({
                    type:"logging",
                    room_name:room_data.room_name,
                    log_items:[{
                        time:(new Date()).getTime() / 1000.0,
                        uuid:crypto.randomUUID(),
                        type:"register",
                        disabled:false,
                        user_name: my_name,
                    }]
                }).then(data => {
                    $("#registering").hide();
                    if(data.result == "success"){
                        $("#home_menu").hide();
                        $("#room_window").show();
                        render(data.room_data);
                    }else if(data.result == "unexisted"){
                        alert(`ルームが存在しませんでした。`);
                    }
                }).catch(error => {
                    $("#registering").hide();
                    console.error(error);
                    alert(`新規登録に失敗しました。(${error})`);
                });
            }
        }else if(data.result == "unexisted"){
            alert(`ルームが存在しませんでした。`);
        }
    }).catch(error => {
        $("#loading").hide();
        console.error(error);
        alert(`ルーム参加に失敗しました。(${error})`);
    });
}

function render(room_data){
    console.log("rendering...");
    console.log(room_data);
    room_name = room_data.room_name;
    rendered_room_data = room_data;

    //BAN確認
    if(room_data.log.some(log => log.type == "kick" && log.target_name == my_name && !log.disabled)){
        $("#kick").show();
        return;
    }

    $("#room_window #users").empty();
    $("#room_window #boxes").empty();
    $("#room_window #log_window").empty();

    // ログ解析
    let counters = calc_counters(room_data);
    console.log(counters);


    
    this.add_box(my_name,counters[my_name].counters,true,"user");//自分のボックスを追加
    for(let [counter_name,{is_box:is_box,counters:counter,banned:banned}] of Object.entries(counters)){
        if(counter_name != my_name && !banned){
            if(is_box){
                this.add_box(counter_name,counter,true,"box");//独立ボックスを追加
            }else{
                this.add_box(counter_name,counter,false,"user");//ゲストのボックスを追加
            }
        }
        
    }
    // for(let user_id in this.names){
    //     let user_name = this.names[user_id];
    //     if(user_name != my_name){
    //         console.log(user_id,user_name);
    //         this.add_box(user_name,this.options.user.counters,false,user_name == this.host_name ? "crown" : "user","user",all_left);//ゲストのボックスを追加
    //     }
    // }
    // for(let box_name in filtered_counters){
    //     for(let counter_name in filtered_counters[box_name]){
    //         let num = filtered_counters[box_name][counter_name].num;
    //         this.counters[box_name][counter_name].num = num;
    //         this.counters[box_name][counter_name].display.text(num);
    //     }
    // }
}

function calc_counters(room_data){
    let counters = {};

    // ### 初期化 ###
    //ボックス追加
    room_data.structure.boxes.forEach(box => {
        counters[box.name] = {counters:[],is_box:true}; 
        box.counters.forEach(counter => {
            counters[box.name].counters.push({
                name:counter.name,
                val:counter.init_val,
            });
        });
    });

    // ### ログ解読 ###
    for(let log of room_data.log){
        if(log.type == "create_room"){
            display_log(log,`ルームが作成されました。`,true);
        }else if(log.type == "register"){
            display_log(log,`新規参加しました。`,true);
            counters[log.user_name] = {counters:[],is_box:false,banned:false}; 
            room_data.structure.user.counters.forEach(counter => {
                counters[log.user_name].counters.push({
                    name:counter.name,
                    val:counter.init_val,
                });
            });
        }else if(log.type == "rewrite"){
            display_log(log,`"${log.box_name}"の"${log.counter_name}"を${log.value}に書き換えました。`);
            if(!log.disabled){
                counters[log.box_name].counters.find(counter => counter.name == log.counter_name).val = log.value;
            }
        }else if(log.type == "send"){
            display_log(log,`"${log.from_box_name}"の"${log.from_counter_name}"から"${log.to_box_name}"の"${log.to_counter_name}"に${log.value}だけ送信しました。`);
            if(!log.disabled){
                counters[log.from_box_name].counters.find(counter => counter.name == log.from_counter_name).val -= log.value;
                counters[log.to_box_name].counters.find(counter => counter.name == log.to_counter_name).val += log.value;
            }
        }else if(log.type == "send_all"){
            let value = counters[log.from_box_name].counters.find(counter => counter.name == log.from_counter_name).val;
            display_log(log,`"${log.from_box_name}"の"${log.from_counter_name}"から"${log.to_box_name}"の"${log.to_counter_name}"に全送信(${value})しました。`);
            if(!log.disabled){
                counters[log.to_box_name].counters.find(counter => counter.name == log.to_counter_name).val += value;
                counters[log.from_box_name].counters.find(counter => counter.name == log.from_counter_name).val = 0;
            }
        }else if(log.type == "kick"){
            display_log(log,`ユーザー"${log.target_name}"をBANしました。`);
            if(!log.disabled){
                counters[log.target_name].banned = true;
            }
        }
    }

    return counters;
}

function display_log(log,log_txt,locked=false){
    let log_elm = $(`<div class="${log.disabled?"log_box-disabled":"log_box"}"><img id="ctrl" src="source/${log.disabled?"enable":locked?"locked":"disable"}.svg" class="log_control"/>${`< ${"user_name" in log?log.user_name:"SYSTEM"} >(${new Date(log.time*1000).toLocaleString("ja-JP")}) `+log_txt}</div>`);
    $("#room_window #log_window").prepend(log_elm);
    if(!locked){
        log_elm.children("#ctrl").on("click",()=>{
            if(confirm("選択したログを無効化/有効化しますか?")){
                $("#connecting").show();
                request({
                    type:"change_ability",
                    room_name:room_name,
                    uuid:log.uuid,
                    disabled:!log.disabled,
                }).then(data => {
                    $("#connecting").hide();
                    if(data.result == "success"){
                        render(data.room_data);
                    }else if(data.result == "room_unexisted"){
                        alert("ルームが存在しませんでした。");
                        $("#unsolvable").show();
                    }else if(data.result == "log_unexisted"){
                        alert("ログが存在しませんでした。");
                    }
                }).catch(error => {
                    $("#connecting").hide();
                    console.error(error);
                    alert(`データ送受信に失敗しました。(${error})`);
                    render(rendered_room_data);
                });
            }
        });
    }
}

function add_box(box_name,counters,can_control,role){

    let box = $(`
        <div class="common_box" data-box-name="${box_name}">
            <text id="user_name">${box_name}</text><img class="icon" src="source/${role}.svg">
            <div id="counters" class="side"></div>${role == "user"&&box_name!=my_name?'<button id="kick-trg">×</button>':""}
        </div>
    `);//ユーザーボックス生成

    for(let counter of counters){//カウンタ
        let counter_obj;
        if(can_control){

            counter_obj = $(`<div class="counter">
                <text class="counter_name">${counter.name}</text>
                <text id="num">${counter.val}</text>
                <input type="number" value="${counter.val}" class="rewrite-num" hidden>
                <input type="radio" name="address" data-counter-name="${counter.name}" data-box-name="${box_name}" hidden><br>
                <button class="counter_controller" id="rewrite">_</button>
                <button class="counter_controller" id="rewrite_accept" hidden>✓</button>
                <button class="counter_controller" id="send">↑</button>
            </div>`);
            counter_obj.children("#rewrite").on('click', ()=>{//再入力
                $(".counter_controller").prop("disabled",true);
                counter_obj.children("#rewrite_accept").prop("disabled",false);
                counter_obj.children("#rewrite").hide();
                counter_obj.children("#num").hide();
                counter_obj.children("#rewrite_accept").show();
                counter_obj.children(".rewrite-num").show();
            });
            counter_obj.children("#rewrite_accept").on('click', ()=>{//再入力了承ボタン
                $("#connecting").show();
                request({
                    type:"logging",
                    room_name:room_name,
                    log_items:[{
                        time:(new Date()).getTime() / 1000.0,
                        uuid:crypto.randomUUID(),
                        type:"rewrite",
                        disabled:false,
                        user_name:my_name,
                        box_name:box_name,
                        counter_name:counter.name,
                        value: Number(counter_obj.children(".rewrite-num").val()),
                    }]
                }).then(data => {
                    $("#connecting").hide();
                    if(data.result == "success"){
                        render(data.room_data);
                    }else if(data.result == "unexisted"){
                        alert("ルームが存在しませんでした。");
                        $("#unsolvable").show();
                    }
                }).catch(error => {
                    $("#connecting").hide();
                    console.error(error);
                    alert(`データ送受信に失敗しました。(${error})`);
                    render(rendered_room_data);
                });
            });
            counter_obj.children("#send").on('click', ()=>{//カウントの送信
                $(".counter_controller").prop("disabled",true);
                $("input[name=address]").show();
                $("#number_enterplace").prop("disabled",false);
                $("#all_send").prop("disabled",false);
                $("#accept_send").prop("disabled",false);
                $("#cancel_send").prop("disabled",false);
                send_from_box_name = box_name;
                send_from_counter_name = counter.name;
            });
        }else{
            counter_obj = $(`<div class="counter">
                <text class="counter_name">${counter.name}</text>
                <text id="num">${counter.val}</text>
                <input type="radio" name="address" data-counter-name="${counter.name}" data-box-name="${box_name}" hidden><br>
            </div>`);
        }
        box.children("#counters").append(counter_obj);
    }
    
    if(role == "user"){
        $("#room_window #users").append(box);
        box.children("#kick-trg").on("click",()=>{


            if(confirm(`${box_name}をBANしますか？`)){
                $("#connecting").show();
                request({
                    type:"logging",
                    room_name:room_name,
                    log_items:[{
                        time:(new Date()).getTime() / 1000.0,
                        uuid:crypto.randomUUID(),
                        type:"kick",
                        disabled:false,
                        user_name:my_name,
                        target_name:box_name
                    }]
                }).then(data => {
                    $("#connecting").hide();
                    if(data.result == "success"){
                        render(data.room_data);
                    }else if(data.result == "unexisted"){
                        alert("ルームが存在しませんでした。");
                        $("#unsolvable").show();
                    }
                }).catch(error => {
                    $("#connecting").hide();
                    console.error(error);
                    alert(`データ送受信に失敗しました。(${error})`);
                    render(rendered_room_data);
                });
            }
        });
    }else{
        $("#room_window #boxes").append(box);
    }
    
}



//ルーム参加トリガ
$("#join-trg").on("click",()=>{
    my_name = $("#my_name").val();
    if(my_name){
        Cookies.set("nick_name", my_name, { expires: 7 });
        let room_name = $("#join-room-name").val();
        if(room_name){//入力されているか
            //ルーム参加処理
            join_room(room_name);
            
        }else{
            alert("ルーム名を入力してください。");
        }
    }else{
        alert("ニックネームを入力してください。");
    }
});

//ルーム作成トリガ
$("#make-trg").on("click",()=>{
    my_name = $("#my_name").val();
    if(my_name){
        Cookies.set("nick_name", my_name, { expires: 7 });
        make_room();
    }else{
        alert("ニックネームを入力してください。");
    }
});

$("#cancel_send").on("click",()=>{//送信キャンセル
    $(".counter_controller").prop("disabled",false);
    $("input[name=address]").hide();
    $("#number_enterplace").val("");
    $("#number_enterplace").prop("disabled",true);
    $("#all_send").prop("disabled",true);
    $("#accept_send").prop("disabled",true);
    $("#cancel_send").prop("disabled",true);
});

$("#accept_send").on("click",()=>{//送信了承
    if($("#number_enterplace").val()){
        let address_elm = $("input[name=address]:checked");
        if(address_elm.length == 1){
            if(address_elm.data("box-name") == send_from_box_name && address_elm.data("counter-name") == send_from_counter_name){
                alert("送信元と送信先は異なっている必要があります。");
            }else{
                $("#connecting").show();
                request({
                    type:"logging",
                    room_name:room_name,
                    log_items:[{
                        time:(new Date()).getTime() / 1000.0,
                        uuid:crypto.randomUUID(),
                        type:"send",
                        disabled:false,
                        user_name:my_name,
                        from_box_name:send_from_box_name,
                        from_counter_name:send_from_counter_name,
                        to_box_name:address_elm.data("box-name"),
                        to_counter_name:address_elm.data("counter-name"),
                        value: Number($("#number_enterplace").val()),
                    }]
                }).then(data => {
                    $("#connecting").hide();
                    if(data.result == "success"){
                        render(data.room_data);
                    }else if(data.result == "unexisted"){
                        alert("ルームが存在しませんでした。");
                        $("#unsolvable").show();
                    }
                }).catch(error => {
                    $("#connecting").hide();
                    console.error(error);
                    alert(`データ送受信に失敗しました。(${error})`);
                    render(rendered_room_data);
                });
            }
        }else{
            alert("送信先を選択してください。");
        }
    }else{
        alert("送る量を入力してください。");
    }
});

$("#all_send").on("click",()=>{//全送信了承
    let address_elm = $("input[name=address]:checked");
    if(address_elm.length == 1){
        if(address_elm.data("box-name") == send_from_box_name && address_elm.data("counter-name") == send_from_counter_name){
            alert("送信元と送信先は異なっている必要があります。");
        }else{
            $("#connecting").show();
            request({
                type:"logging",
                room_name:room_name,
                log_items:[{
                    time:(new Date()).getTime() / 1000.0,
                    uuid:crypto.randomUUID(),
                    type:"send_all",
                    disabled:false,
                    user_name:my_name,
                    from_box_name:send_from_box_name,
                    from_counter_name:send_from_counter_name,
                    to_box_name:address_elm.data("box-name"),
                    to_counter_name:address_elm.data("counter-name"),
                }]
            }).then(data => {
                $("#connecting").hide();
                if(data.result == "success"){
                    render(data.room_data);
                }else if(data.result == "unexisted"){
                    alert("ルームが存在しませんでした。");
                    $("#unsolvable").show();
                }
            }).catch(error => {
                $("#connecting").hide();
                console.error(error);
                alert(`データ送受信に失敗しました。(${error})`);
                render(rendered_room_data);
            });
        }
    }else{
        alert("送信先を選択してください。");
    }
});

$("#reload").on("click",()=>{
    //ルーム情報取得
    $("#loading").show();
    request({
        type:"get_room",
        room_name:room_name,
    }).then(data => {
        $("#loading").hide();
        if(data.result == "success"){
            render(data.room_data);
        }else if(data.result == "unexisted"){
            alert("ルームが存在しませんでした。");
            $("#unsolvable").show();
        }
    }).catch(error => {
        $("#loading").hide();
        console.error(error);
        alert(`ルーム参加に失敗しました。(${error})`);
    });
});

//ニックネーム読み込み
if(Cookies.get("nick_name")){
    $("#my_name").val(Cookies.get("nick_name"));
}

let my_name;
let room_name;
let rendered_room_data;
let send_from_box_name = "";
let send_from_counter_name = "";
const SERVER_URI = "https://script.google.com/macros/s/AKfycbz9Mgo9Y-e1x-FBgzwkM4vFGZycGeZAXI-0d5ivou5HmAeTghe10y3ZhjchHG2Blq0X/exec";