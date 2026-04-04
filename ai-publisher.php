<?php
/*
Plugin Name: AI Publisher V6 ULTRA PRO
Description: Full auto WordPress : multi-niches, trends FR/US/ES, scoring viral avancé CTR historique, images IA multiples, interlink, auto kill/boost, dashboard CTR graphique.
Version: 6.0
Author: Dr Starck
*/

if (!defined('ABSPATH')) exit;

// ================= DATABASE ===================
register_activation_hook(__FILE__, 'aap_create_db');
function aap_create_db() {
    global $wpdb;
    $table_name = $wpdb->prefix . 'aap_tracking';
    $charset_collate = $wpdb->get_charset_collate();
    $sql = "CREATE TABLE $table_name (
        id bigint(20) NOT NULL AUTO_INCREMENT,
        post_id bigint(20) NOT NULL,
        timestamp int(11) NOT NULL,
        ctr float DEFAULT 0 NOT NULL,
        reads_count int(11) DEFAULT 0 NOT NULL,
        PRIMARY KEY  (id),
        KEY post_id (post_id)
    ) $charset_collate;";
    require_once(ABSPATH . 'wp-admin/includes/upgrade.php');
    dbDelta($sql);
}

// ================= ADMIN ===================
add_action('admin_menu', function() {
    add_menu_page('AI Publisher','AI Publisher','manage_options','aap','aap_admin_page','dashicons-admin-generic',6);
});

function aap_admin_page() {
    if (isset($_POST['save'])) {
        if (!isset($_POST['aap_nonce']) || !wp_verify_nonce($_POST['aap_nonce'],'aap_save_settings')) wp_die('Nonce vérification échouée.');
        update_option('aap_niche',sanitize_text_field($_POST['niche']));
        update_option('aap_openai',sanitize_text_field($_POST['api']));
        update_option('aap_model',sanitize_text_field($_POST['model']));
        echo "<div class='updated'><p>✅ Sauvegardé</p></div>";
    }
    ?>
    <div class="wrap">
        <h1>AI Publisher V6 ULTRA PRO</h1>
        <form method="post">
            <?php wp_nonce_field('aap_save_settings','aap_nonce'); ?>
            <label>Niche :</label><br>
            <input name="niche" value="<?php echo esc_attr(get_option('aap_niche')); ?>" style="width:300px"><br><br>
            <label>OpenAI API Key :</label><br>
            <input name="api" type="password" value="<?php echo esc_attr(get_option('aap_openai')); ?>" style="width:300px"><br><br>
            <label>Image Model :</label><br>
            <select name="model">
                <option value="dall-e-3" <?php selected(get_option('aap_model'), 'dall-e-3'); ?>>DALL-E 3 (High quality)</option>
                <option value="dall-e-2" <?php selected(get_option('aap_model'), 'dall-e-2'); ?>>DALL-E 2 (Cheaper)</option>
            </select><br><br>
            <button name="save" class="button button-primary">Sauvegarder</button>
        </form>
        <h2>Dashboard CTR Live</h2>
        <canvas id="aap_ctr_chart" width="800" height="400"></canvas>
        <?php
        global $wpdb;
        $table_name = $wpdb->prefix . 'aap_tracking';
        $log_data = $wpdb->get_results("SELECT * FROM $table_name ORDER BY timestamp DESC LIMIT 100", ARRAY_A);
        echo "<pre style='max-height:200px;overflow:auto'>".esc_html(print_r($log_data, true))."</pre>";
        ?>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <script>
        (function(){
            const raw = <?php echo wp_json_encode($log_data); ?>;
            const labels = raw.map(r=>new Date(r.timestamp*1000).toLocaleTimeString());
            const ctrs = raw.map(r=>r.ctr || 0);
            new Chart(document.getElementById('aap_ctr_chart'),{
                type:'line',
                data:{labels:labels,datasets:[{label:'CTR %',data:ctrs,borderColor:'red',fill:false}]},
            });
        })();
        </script>
    </div>
    <?php
}

// ================= CRON ===================
add_action('init',function(){
    if(!wp_next_scheduled('aap_hourly_event')) wp_schedule_event(time(),'hourly','aap_hourly_event');
});
add_action('aap_hourly_event','aap_publish_viral_posts');
register_deactivation_hook(__FILE__, function(){ wp_clear_scheduled_hook('aap_hourly_event'); });

// ================= PUBLISH + AUTO KILL/BOOST ===================
function aap_publish_viral_posts() {
    require_once(ABSPATH . 'wp-admin/includes/file.php');
    require_once(ABSPATH . 'wp-admin/includes/media.php');
    require_once(ABSPATH . 'wp-admin/includes/image.php');

    $api = get_option('aap_openai');
    if (!$api) return;

    $countries = ['FR','US','ES'];
    $max_articles = 5; // Max per cron run
    $count = 0;
    foreach($countries as $c){
        if ($count >= $max_articles) break;
        $res = wp_remote_get("https://trends.google.com/trends/trendingsearches/daily/rss?geo=$c");
        if (is_wp_error($res)) continue;
        $rss = @simplexml_load_string(wp_remote_retrieve_body($res));
        if(!$rss) continue;
        $topics=array_slice(array_map(fn($i)=>(string)$i->title,$rss->channel->item),0,5);

        foreach($topics as $topic){
            if ($count >= $max_articles) break;
            $score = aap_viral_score($topic,$api);
            if($score<7) continue;
            $count++;

            $title = aap_generate_text("Titre ultra viral CTR élevé pour: $topic",$api);
            $content = aap_generate_text("Article SEO 600 mots sur: $title",$api);

            $post_id = wp_insert_post(['post_title'=>$title,'post_content'=>$content,'post_status'=>'publish']);
            if(!$post_id) continue;

            // Interlink automatique
            $posts=get_posts(['numberposts'=>3]);
            foreach($posts as $p) if($p->ID!=$post_id) $content.="<p><a href='".get_permalink($p->ID)."'>Lire aussi</a></p>";
            wp_update_post(['ID'=>$post_id,'post_content'=>$content]);

            // Images IA multiples (2 à 4)
            $num_images = rand(2,4);
            $images_html = '';
            for($i=0;$i<$num_images;$i++){
                $img_url=aap_generate_image("image accrocheuse $i pour : $title",$api);
                if($img_url){
                    $tmp=download_url($img_url);
                    if(!is_wp_error($tmp)){
                        $file=['name'=>"ai_$i.jpg",'tmp_name'=>$tmp];
                        $id=media_handle_sideload($file,$post_id);
                        if(!is_wp_error($id)) {
                            $img_src = wp_get_attachment_url($id);
                            $images_html .= "<p><img src='".esc_url($img_src)."' alt='".esc_attr($title)."' style='width:100%'></p>";
                            if ($i === 0) set_post_thumbnail($post_id,$id);
                        }
                    }
                }
            }
            if ($images_html) {
                $content .= $images_html;
                wp_update_post(['ID'=>$post_id,'post_content'=>$content]);
            }

            // Log initial CTR
            global $wpdb;
            $wpdb->insert($wpdb->prefix . 'aap_tracking', [
                'post_id' => $post_id,
                'timestamp' => time(),
                'ctr' => 0,
                'reads_count' => 0
            ]);
        }
    }

    // Auto kill/boost basé sur CTR historique
    global $wpdb;
    $table_name = $wpdb->prefix . 'aap_tracking';
    $stats_results = $wpdb->get_results("SELECT post_id, SUM(ctr) as total_ctr, SUM(reads_count) as total_reads FROM $table_name GROUP BY post_id", ARRAY_A);
    $stats = [];
    if ($stats_results) {
        foreach ($stats_results as $s) {
            $stats[$s['post_id']] = ['ctr' => $s['total_ctr'], 'reads' => $s['total_reads']];
        }
    }

    $posts = get_posts([
            'numberposts' => 50,
            'post_status' => 'publish',
            'date_query' => [['before' => '24 hours ago']] // Grace period: 24 hours
        ]);

    // Cleanup: Delete tracking data older than 30 days
    $thirty_days_ago = time() - (30 * DAY_IN_SECONDS);
    $wpdb->query($wpdb->prepare("DELETE FROM $table_name WHERE timestamp < %d", $thirty_days_ago));

    foreach ($posts as $p) {
        if (isset($stats[$p->ID])) {
            $reads = (int)$stats[$p->ID]['reads'];
            $ctr = (int)$stats[$p->ID]['ctr'];
            $avg_ctr = $reads > 0 ? $ctr / $reads : $ctr;
            if ($avg_ctr < 3 && $reads > 10) { // Also require some minimum reads
                wp_trash_post($p->ID);
            } elseif ($avg_ctr > 10 && strpos($p->post_content, '🔥 Boost automatique !') === false) {
                wp_update_post(['ID' => $p->ID, 'post_content' => $p->post_content . "<p>🔥 Boost automatique !</p>"]);
            }
        }
    }
}

// ================= VIRAL SCORE ===================
function aap_viral_score($topic,$api){
    $text=aap_generate_text("Évalue le potentiel viral (0-10) de ce sujet: $topic",$api);
    if(preg_match('/(\d+)/',$text,$m)) return min(10,max(0,intval($m[1])));
    return 5;
}

// ================= OPENAI ===================
function aap_generate_text($prompt,$api){
    $api_key=get_option('aap_openai');
    $res=wp_remote_post("https://api.openai.com/v1/chat/completions",[
        'headers'=>['Authorization'=>'Bearer '.$api_key,'Content-Type'=>'application/json'],
        'body'=>json_encode(['model'=>'gpt-4o-mini','messages'=>[['role'=>'user','content'=>$prompt]]])
    ]);
    if(is_wp_error($res)) return false;
    $body=json_decode(wp_remote_retrieve_body($res),true);
    return $body['choices'][0]['message']['content']??'';
}

function aap_generate_image($prompt,$api){
    $api_key=get_option('aap_openai');
    $model=get_option('aap_model', 'dall-e-3');
    $res=wp_remote_post("https://api.openai.com/v1/images/generations",[
        'headers'=>['Authorization'=>'Bearer '.$api_key,'Content-Type'=>'application/json'],
        'body'=>json_encode(['model'=>$model,'prompt'=>$prompt,'size'=>'1024x1024'])
    ]);
    if(is_wp_error($res)) return false;
    $body=json_decode(wp_remote_retrieve_body($res),true);
    return $body['data'][0]['url']??'';
}

// ================= TRACKING CTR ===================
add_action('rest_api_init', function(){
    register_rest_route('aap','/track',[
        'methods'=>'POST',
        'permission_callback' => '__return_true',
        'callback'=>function($req){
            // Rate limiting (simple)
            $ip = $_SERVER['REMOTE_ADDR'] ?? '';
            $transient_key = 'aap_track_limit_' . md5($ip);
            $requests = get_transient($transient_key) ?: 0;
            if ($requests > 20) return ['ok' => false, 'error' => 'Rate limit exceeded'];
            set_transient($transient_key, (int)$requests + 1, 60);

            // Bot detection
            $user_agent = $_SERVER['HTTP_USER_AGENT'] ?? '';
            $bots = ['Googlebot', 'Google-InspectionTool', 'Storebot-Google', 'Bingbot', 'Slurp', 'DuckDuckBot', 'Baiduspider', 'YandexBot'];
            foreach ($bots as $bot) {
                if (stripos($user_agent, $bot) !== false) {
                    return ['ok' => true, 'bot' => true];
                }
            }

            $data = json_decode($req->get_body(), true);
            if (!$data || !isset($data['url'])) return ['ok' => false];

            $post_id = url_to_postid($data['url']);
            if (!$post_id) return ['ok' => false, 'error' => 'No post found'];

            global $wpdb;
            $wpdb->insert($wpdb->prefix . 'aap_tracking', [
                'post_id' => $post_id,
                'timestamp' => time(),
                'ctr' => ($data['scroll'] ?? 0) > 300 ? 5 : 1,
                'reads_count' => ($data['scroll'] ?? 0) > 300 ? 1 : 0
            ]);

            return ['ok'=>true];
        }
    ]);
});

// ================= SEO / GOOGLE DISCOVER ===================
add_action('wp_head', function() {
    echo '<meta name="robots" content="max-image-preview:large">' . PHP_EOL;
});

add_action('wp_footer', function() {
    if (is_single()) {
        global $post;
        $author_id = $post->post_author;
        $author_name = get_the_author_meta('display_name', $author_id);
        $publish_date = get_the_date('c', $post->ID);
        $modified_date = get_the_modified_date('c', $post->ID);
        $thumbnail_id = get_post_thumbnail_id($post->ID);
        $thumbnail_url = wp_get_attachment_image_url($thumbnail_id, 'full');

        $json_ld = [
            "@context" => "https://schema.org",
            "@type" => "NewsArticle",
            "headline" => get_the_title($post->ID),
            "datePublished" => $publish_date,
            "dateModified" => $modified_date,
            "author" => [
                "@type" => "Person",
                "name" => $author_name,
                "url" => get_author_posts_url($author_id)
            ],
            "publisher" => [
                "@type" => "Organization",
                "name" => get_bloginfo('name'),
                "logo" => [
                    "@type" => "ImageObject",
                    "url" => get_site_icon_url()
                ]
            ],
            "image" => $thumbnail_url ? [$thumbnail_url] : []
        ];
        echo '<script type="application/ld+json">' . wp_json_encode($json_ld) . '</script>' . PHP_EOL;
    }
});


// ================= FRONTEND TRACKING ===================
add_action('wp_footer', function(){
    ?>
    <script>
    (function(){
        const start=Date.now();
        window.addEventListener('beforeunload',function(){
            navigator.sendBeacon('<?php echo esc_url(rest_url("aap/track")); ?>',JSON.stringify({url:location.href,time:Date.now()-start,scroll:window.scrollY}));
        });
    })();
    </script>
    <?php
});
?>